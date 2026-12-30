import { useRef, useState } from 'react'
import { store } from '../store/scrollStore'
import { nav, projects, roomIndex, roomSections } from '../data'
import useWebGLEngine from '../hooks/useWebGLEngine'
import useScrollAnimations from '../hooks/useScrollAnimations'
import useGlobalInput from '../hooks/useGlobalInput'
import { prefersReducedMotion } from '../utils/motion'
import { playIntro } from '../utils/intro'
import Header from '../components/layout/Header'
import Preloader from '../components/layout/Preloader'
import Drawer from '../components/panels/Drawer'
import Hero from '../components/sections/Hero'
import WhyMe from '../components/sections/WhyMe'
import Statement from '../components/sections/Statement'
import About from '../components/sections/About'
import Room from '../components/sections/Room'
import Shots from '../components/sections/Shots'
import Window from '../components/sections/Window'
import Contact from '../components/sections/Contact'
import Trades from '../components/sections/Trades'

export default function App() {
  const root = useRef(null),
    canvas = useRef(null),
    fade = useRef(null),
    flash = useRef(null)
  const [active, setActive] = useState('hero')
  const [beat, setBeat] = useState(0)
  const [project, setProject] = useState(0)
  const [menu, setMenu] = useState(false)
  const [lamp, setLamp] = useState(true)
  const [drawer, setDrawer] = useState(null)
  const [flip, setFlip] = useState(false)

  const { ready, noGL } = useWebGLEngine(canvas, fade, root)
  const lenis = useScrollAnimations(root, { setActive, setBeat, setFlip, setDrawer })

  const open = (id) => {
    store.drawer = true
    setDrawer(id)
  }
  const close = () => {
    store.drawer = false
    setDrawer(null)
  }
  useGlobalInput(root, () => {
    close()
    setMenu(false)
  })

  const start = () => {
    // deep links such as /#projects
    const hash = window.location.hash.slice(1)
    if (nav.some(([id]) => id === hash)) goTo(hash)
    playIntro(flash.current, prefersReducedMotion())
  }

  const scrollToEl = (y) => (lenis.current ? lenis.current.scrollTo(y, { duration: 1.6 }) : window.scrollTo(0, y))
  const goTo = (id, replay) => {
    setMenu(false)
    if (replay) {
      lenis.current ? lenis.current.scrollTo(0, { immediate: true }) : window.scrollTo(0, 0)
      store.intro = 0
      setTimeout(start, 250)
      return
    }
    const el = document.getElementById(id)
    const extra =
      el.classList.contains('tall') && id !== 'hero'
        ? (el.offsetHeight - window.innerHeight) * ({ about: 0.05, why: 0.75, room: 0.1, statement: 0.4 }[id] ?? 0.35)
        : 0
    scrollToEl(el.offsetTop + extra)
    history.replaceState(null, '', `#${id}`)
  }

  const selectProject = (i) => {
    store.project = i
    setProject(i)
  }
  const pull = () => {
    store.lamp = !lamp
    setLamp(!lamp)
  }
  const inRoom = roomSections.includes(active)
  const light = active === 'trades' || active === 'contact'

  return (
    <div
      ref={root}
      className={`app ${light ? 'light' : ''} ${noGL ? 'nogl' : ''} ${drawer ? 'drawer-open' : ''}`}
      data-active={active}
    >
      <canvas ref={canvas} className="stage" aria-hidden="true" />
      <canvas ref={fade} className="fade" aria-hidden="true" />
      <div ref={flash} className="flash" />
      <Preloader ready={ready} onDone={start} />
      <Header
        active={active}
        menu={menu}
        lamp={lamp}
        inRoom={inRoom}
        goTo={goTo}
        onToggleLamp={pull}
        onToggleMenu={() => setMenu(!menu)}
      />

      <main>
        <Hero />
        <WhyMe />
        <Statement />
        <About beat={beat} />
        <Room goTo={goTo} index={roomIndex} />
        <Shots onOpen={open} />
        <Window goTo={goTo} />
        <Contact />
        <Trades flip={flip} setFlip={setFlip} goTo={goTo} />
      </main>
      {inRoom && active !== 'room' && !drawer && (
        <button className="dot" onClick={() => open(active)} aria-label="Open this">
          <i />
        </button>
      )}
      {drawer && <Drawer id={drawer} project={project} select={selectProject} onClose={close} goTo={goTo} />}
    </div>
  )
}
