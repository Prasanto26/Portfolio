import * as THREE from 'three'
import { store } from '../../store/scrollStore'
import { glowTex, rand } from '../utils/textures'

const { clamp, lerp, smoothstep } = THREE.MathUtils

function nameTargets(text, count) {
  const c = document.createElement('canvas')
  c.width = 1600
  c.height = 320
  const g = c.getContext('2d')
  g.fillStyle = '#fff'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '800 270px "Figtree Variable", sans-serif'
  g.fillText(text, 800, 170, 1560)
  const textW = Math.min(g.measureText(text).width, 1560) / 100
  const d = g.getImageData(0, 0, 1600, 320).data,
    pts = []
  for (let y = 0; y < 320; y += 3)
    for (let x = 0; x < 1600; x += 3) if (d[(y * 1600 + x) * 4 + 3] > 128) pts.push([x, y])
  const out = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const [x, y] = pts[(rand() * pts.length) | 0] || [800, 160]
    out.set(
      [(x - 800) / 100 + (rand() - 0.5) * 0.04, -(y - 160) / 100 + (rand() - 0.5) * 0.04, (rand() - 0.5) * 0.15],
      i * 3,
    )
  }
  return { out, textW }
}

const pointsMat = (uniforms, lines) =>
  new THREE.ShaderMaterial({
    uniforms,
    defines: lines ? { LINES: 1 } : {},
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
    uniform float uForm, uBurst, uTime, uPx, uFit, uFade, uTrail; uniform vec2 uMouse;
    attribute vec3 aName; attribute float aSeed, aTail;
    varying float vA; varying float vS;
    void main(){
      vec3 g = position;
      float r = length(g.xz), a = atan(g.z, g.x) + uTime*.12/(.6+r*.25);
      g.x = cos(a)*r; g.z = sin(a)*r;
      float c = cos(.55), s = sin(.55);
      g.yz = mat2(c,s,-s,c)*g.yz;
      float f = smoothstep(aSeed*.35, .65+aSeed*.35, uForm);
      vec3 p = mix(g, aName*vec3(uFit,uFit,1.), f);
      // the name breaks into grain, then every grain streaks outward from a point just under it
      float b = clamp(uBurst - aTail * uTrail * (.3 + aSeed), 0., 1.);
      float go = pow(smoothstep(aSeed*.22, 1., b), 1.6);
      p.xy += (vec2(fract(aSeed*173.), fract(aSeed*291.)) - .5) * smoothstep(0., .25, b) * .5;
      vec2 from = p.xy - vec2(0., -1.3);
      p.xy += normalize(from + vec2(sin(aSeed*91.), cos(aSeed*47.))*.35) * go * (5. + fract(aSeed*57.)*19.);
      p.y += go * (1. - go) * (sin(aSeed*37.) * 2.5 + 1.5);
      p.z += go * (fract(aSeed*13.) * 11. - 3.);
      vec2 away = p.xy - uMouse; float push = smoothstep(1.3, 0., length(away));
      p.xy += normalize(away + .001) * push * (.4 + aSeed) * f;
      vec4 mv = modelViewMatrix * vec4(p,1.);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = uPx * (.8 + pow(aSeed,3.)*3.2) * (12. / -mv.z);
      vS = aSeed; vA = (1. - smoothstep(.72, 1., uBurst)) * uFade * (1. - aTail);
    }`,
    fragmentShader: `
    varying float vA; varying float vS;
    void main(){
      #ifdef LINES
      float d = .2;
      #else
      float d = length(gl_PointCoord-.5); if(d>.5) discard;
      #endif
      vec3 col = mix(vec3(1.,.9,.62), vec3(.75,.85,1.), step(.82,vS));
      float k = .85;
      #ifdef LINES
      k = .2;
      #endif
      gl_FragColor = vec4(col, smoothstep(.5,.0,d)*vA*k);
    }`,
  })

export function createSpace({ small, dpr, first, title, assets }) {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200)
  camera.position.set(0, 0, 14)

  // galaxy -> name particles
  const N = small ? 9000 : 22000
  const pos = new Float32Array(N * 3),
    seed = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    const r = Math.pow(rand(), 2) * 7.5,
      a = (i % 3) * 2.094 + r * 0.9 + (rand() - 0.5) * 0.9
    pos.set([Math.cos(a) * r, (rand() - 0.5) * 0.5 * Math.exp(-r * 0.25), Math.sin(a) * r], i * 3)
    seed[i] = rand()
  }
  const geo = new THREE.BufferGeometry()
  const name = nameTargets(first + '.', N)
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('aName', new THREE.BufferAttribute(name.out, 3))
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
  const u = {
    uForm: { value: 0 },
    uBurst: { value: 0 },
    uTrail: { value: 0 },
    uTime: { value: 0 },
    uPx: { value: dpr },
    uFit: { value: 1 },
    uFade: { value: 1 },
    uMouse: { value: new THREE.Vector2(99, 99) },
  }
  const particles = new THREE.Points(geo, pointsMat(u))
  particles.frustumCulled = false
  scene.add(particles)
  // same grains as short line segments, so fast ones smear into streaks
  const lg = new THREE.BufferGeometry(),
    M2 = Math.floor(N * 0.6)
  for (const [key, size] of [
    ['position', 3],
    ['aName', 3],
    ['aSeed', 1],
  ]) {
    const src = geo.attributes[key].array,
      out = new Float32Array(M2 * 2 * size)
    for (let i = 0; i < M2; i++)
      for (let e = 0; e < 2; e++) out.set(src.subarray(i * size, (i + 1) * size), (i * 2 + e) * size)
    lg.setAttribute(key, new THREE.BufferAttribute(out, size))
  }
  lg.setAttribute(
    'aTail',
    new THREE.BufferAttribute(
      Float32Array.from({ length: M2 * 2 }, (_, i) => i % 2),
      1,
    ),
  )
  const streaks = new THREE.LineSegments(lg, pointsMat(u, true))
  streaks.frustumCulled = false
  streaks.visible = false
  scene.add(streaks)

  // glowing galactic core and faint orbit lines
  const core = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex(),
      color: '#ffe9b0',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
  scene.add(core)
  const orbits = new THREE.Group()
  scene.add(orbits)
  const orbitMat = new THREE.LineBasicMaterial({ color: '#8fa6e8', transparent: true, opacity: 0.07 })
  for (const r of [6.2, 7.4, 9.1]) {
    orbits.add(
      new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(
          Array.from(
            { length: 160 },
            (_, i) => new THREE.Vector3(Math.cos(i / 25.46) * r, Math.sin(i / 25.46) * r, -2),
          ),
        ),
        orbitMat,
      ),
    )
  }

  // stars
  const sp = new Float32Array(2400 * 3)
  for (let i = 0; i < 2400; i++) sp.set([(rand() - 0.5) * 80, (rand() - 0.5) * 60, -10 - rand() * 40], i * 3)
  const sg = new THREE.BufferGeometry()
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3))
  const stars = new THREE.Points(
    sg,
    new THREE.PointsMaterial({ color: 0xbfd0ff, size: 0.09, transparent: true, opacity: 0.8 }),
  )
  scene.add(stars)

  // earth, rotated so Gunupur faces the camera
  const R = 11
  const earth = new THREE.Group()
  const earthU = {
    uNight: { value: assets.earthNight },
    uBrc: { value: assets.earthBrc },
    uO: { value: 0 },
    uDim: { value: 1 },
    uTime: { value: 0 },
  }
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(R, 160, 120),
    new THREE.ShaderMaterial({
      uniforms: earthU,
      transparent: true,
      vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv = uv; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = -mv.xyz; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D uNight, uBrc; uniform float uO, uDim, uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        vec3 night = texture2D(uNight, vUv).rgb;               // NASA night lights
        float cloud = texture2D(uBrc, vUv + vec2(uTime*.0012, 0.)).b;
        float land = smoothstep(.02, .2, texture2D(uBrc, vUv).r);
        vec3 base = mix(vec3(.003,.009,.026), vec3(.011,.02,.042), land);
        vec3 col = base + night * vec3(2.6,2.1,1.6) * (1. - cloud*.7);
        col += cloud * vec3(.022,.034,.062);                   // moonlit cloud
        float rim = pow(1. - max(dot(normalize(vN), normalize(vV)), 0.), 3.);
        col += vec3(.05,.2,.62) * rim * 1.3;                   // atmosphere
        gl_FragColor = vec4(col*uDim, uO);
      }`,
    }),
  )
  const lat = THREE.MathUtils.degToRad(19.08),
    lon = THREE.MathUtils.degToRad(83.81)
  globe.rotation.y = -Math.PI / 2 - lon
  const tilt = new THREE.Group()
  tilt.add(globe)
  tilt.rotation.x = lat - 0.72
  earth.add(tilt)
  const atmoMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.BackSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uO: { value: 0 } },
    vertexShader: `varying vec3 n; void main(){ n = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uO; varying vec3 n; void main(){ float i = pow(clamp(-n.z*2.6,0.,1.),2.); gl_FragColor = vec4(.2,.5,1.,i*uO); }`,
  })
  earth.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.04, 64, 48), atmoMat))
  const glow = glowTex()
  const pin = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glow,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    }),
  )
  pin.position.set(0, Math.sin(0.72) * (R + 0.1), Math.cos(0.72) * (R + 0.1))
  pin.scale.setScalar(0.42)
  const pinHolder = new THREE.Group()
  pinHolder.add(pin)
  earth.add(pinHolder)
  scene.add(earth)

  // "why me" constellation
  const cons = new THREE.Group()
  scene.add(cons)
  const nodes = [
    [-6, -1.6],
    [-3, 0.2],
    [0, -1.1],
    [3, 0.6],
    [6, 2.2],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0))
  const lineGeo = new THREE.BufferGeometry().setFromPoints(
    nodes.slice(1).flatMap((n, i) => Array.from({ length: 40 }, (_, k) => nodes[i].clone().lerp(n, k / 39))),
  )
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xe9e3a0, transparent: true }))
  cons.add(line)
  const stardots = nodes.map((n) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    )
    s.position.copy(n)
    cons.add(s)
    return s
  })

  const v = new THREE.Vector3()
  let aspect = 1,
    wordW = 0,
    winW = 0
  return {
    scene,
    camera,
    nodes,
    glow: () => [0.45, 0.6],
    exposure: () => 1.05,
    project(i) {
      // screen position (0..1) of a constellation node
      v.copy(nodes[i]).applyMatrix4(cons.matrixWorld).project(camera)
      return [(v.x + 1) / 2, (1 - v.y) / 2]
    },
    resize(a) {
      aspect = a
      camera.aspect = a
      camera.updateProjectionMatrix()
    },
    update(t) {
      const hero = store.p.hero || 0,
        why = store.p.why || 0,
        about = store.p.about || 0
      const onWhy = store.active === 'why'
      const halfW = Math.tan(THREE.MathUtils.degToRad(22.5)) * 14 * aspect
      u.uTime.value = t
      // match the particle name to the width of the real headline
      const el = title?.()
      if (el && (!wordW || winW !== window.innerWidth)) {
        winW = window.innerWidth
        wordW = el.firstElementChild.offsetWidth
      }
      u.uFit.value =
        el && wordW
          ? ((wordW / winW) * 2 * halfW) / name.textW / (1 + Math.max(0, hero - 0.35) * 0.3)
          : Math.min(1, (halfW * 1.8) / 15)
      if (store.pointer.moved)
        u.uMouse.value.set(store.pointer.x * halfW, -store.pointer.y * Math.tan(THREE.MathUtils.degToRad(22.5)) * 14)
      const k = 1 - store.intro
      core.scale.setScalar(0.5 + Math.sin(Math.min(k, 1) * Math.PI) * 4.5 + k * 0.5)
      core.material.opacity = store.active === 'hero' ? k : 0
      orbits.rotation.z = t * 0.03
      orbitMat.opacity = store.active === 'hero' ? 0.07 * (1 - hero) : 0
      u.uForm.value = store.intro
      // particles sit on top of the headline, then burst away as you scroll
      const burst = onWhy ? 0.55 + clamp(why / 0.36, 0, 1) * 0.45 : clamp((hero - 0.4) / 0.6, 0, 1) * 0.55
      u.uBurst.value = burst
      u.uTrail.value = 0.09 * smoothstep(burst, 0.2, 0.5)
      streaks.visible = burst > 0.2
      // once the solid headline is in, the particles step back
      u.uFade.value = lerp(u.uFade.value, store.intro > 0.99 && hero < 0.37 ? (aspect < 0.8 ? 0 : 0.35) : 1, 0.12)
      particles.visible = store.active === 'hero' || (onWhy && why < 0.36)
      streaks.visible &&= particles.visible

      const reveal = smoothstep(store.intro, 0.88, 1) // Earth arrives with the name
      const lift = smoothstep(hero, 0.02, 0.6)
      const e = onWhy ? 1 : store.active === 'about' ? 0 : reveal
      earth.visible = e > 0.001
      earthU.uO.value = e
      earthU.uDim.value = aspect < 0.8 ? 0.85 : 1
      earthU.uTime.value = t
      atmoMat.uniforms.uO.value = e * 0.8
      pin.material.opacity = e * (0.7 + Math.sin(t * 3) * 0.3)
      const down = onWhy ? smoothstep(why, 0, 0.25) : 0
      earth.position.set(0, lerp(lerp(-8 - (1 - reveal) * 3, -10.5, lift), -15.5, down), -7)
      earth.rotation.y = (1 - reveal) * -0.6 + Math.sin(t * 0.07) * 0.03 + down * 0.25
      earth.scale.setScalar(1 + about * 0.2)

      cons.visible = onWhy
      const fit = Math.min(1, (halfW * 1.7) / 13)
      cons.scale.set(fit, aspect < 0.8 ? 1.25 : 1, 1)
      cons.position.y = aspect < 0.8 ? -0.5 : -0.6
      const draw = clamp((why - 0.05) / 0.6, 0, 1)
      line.geometry.setDrawRange(0, Math.floor(draw * 160))
      stardots.forEach((s, i) => {
        const k = (draw >= i / 4 - 0.02 ? 0.9 : 0.01) * (1 + Math.sin(t * 2 + i) * 0.12)
        s.scale.set(k, (k * cons.scale.x) / cons.scale.y, 1) // keep stars round when the path is stretched
      })

      camera.position.x = store.pointer.x * 0.5
      camera.position.y = -store.pointer.y * 0.3
      camera.lookAt(0, 0, 0)
    },
  }
}
