import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'

export default function Preloader({ ready, onDone }) {
  const el = useRef(null)
  const [n, setN] = useState(0)
  const o = useRef({ v: 0 }).current
  useEffect(() => {
    const paint = () => setN(Math.round(o.v))
    // keep counting while textures and models download
    if (!ready) {
      const t = gsap.to(o, { v: 90, duration: 7, ease: 'power2.out', onUpdate: paint })
      return () => t.kill()
    }
    const tl = gsap.timeline()
    tl.to(o, { v: 100, duration: 1.1, ease: 'power2.inOut', onUpdate: paint })
      .to(el.current.querySelector('svg'), { scale: 0.05, opacity: 0, duration: 0.45, ease: 'power3.in' })
      .to(el.current, { autoAlpha: 0, duration: 0.35, onStart: onDone }, '<0.2')
    return () => tl.kill()
  }, [ready])
  const a = (n / 100) * Math.PI * 2 - Math.PI / 2
  return (
    <div className="preloader" ref={el} role="status" aria-label="Loading">
      <span className="count">{String(n).padStart(3, '0')}</span>
      <svg viewBox="0 0 120 120" width="150" height="150">
        <circle cx="60" cy="60" r="44" fill="none" stroke="#f3e2a4" strokeOpacity=".18" strokeWidth="1" />
        <circle
          cx="60"
          cy="60"
          r="44"
          fill="none"
          stroke="#f3e2a4"
          strokeWidth="1.2"
          pathLength="100"
          strokeDasharray={`${n} 100`}
          transform="rotate(-90 60 60)"
        />
        <circle cx={60 + Math.cos(a) * 44} cy={60 + Math.sin(a) * 44} r="3" fill="#fffbe8" />
      </svg>
    </div>
  )
}
