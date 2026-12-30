import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { store } from '../store/scrollStore'
import { prefersReducedMotion } from '../utils/motion'

gsap.registerPlugin(ScrollTrigger)

/** Smooth scrolling, per-section progress and all GSAP scroll animations. Returns the Lenis ref. */
export default function useScrollAnimations(root, { setActive, setBeat, setFlip, setDrawer }) {
  const lenis = useRef(null)

  useLayoutEffect(() => {
    let l
    if (!prefersReducedMotion()) {
      l = new Lenis({ lerp: 0.11, wheelMultiplier: 1 })
      lenis.current = l
      l.on('scroll', ScrollTrigger.update)
    }
    const raf = (t) => l?.raf(t * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)

    const ctx = gsap.context(() => {
      const sections = gsap.utils.toArray('[data-section]')
      sections.forEach((s) => {
        let span = 1 // measured on refresh, not on every scroll step
        const measure = () => {
          span = Math.max(s.offsetHeight - window.innerHeight, 1)
        }
        measure()
        ScrollTrigger.create({
          onRefresh: measure,
          trigger: s,
          start: 'top top',
          end: 'bottom top',
          onUpdate: (self) => {
            // progress over the sticky (pinned) part of the section
            const p = gsap.utils.clamp(0, 1, (self.scroll() - self.start) / span)
            store.raw[s.id] = p
            if (s.id === 'about') setBeat(p < 0.34 ? 0 : p < 0.64 ? 1 : p < 0.93 ? 2 : -1)
            if (s.id === 'trades' && self.isActive) setFlip(p > 0.55)
          },
        })
        ScrollTrigger.create({
          trigger: s,
          start: 'top 45%',
          end: 'bottom 45%',
          onToggle: (self) => {
            if (self.isActive) {
              store.active = s.id
              store.drawer = false
              setActive(s.id)
              setDrawer(null)
            }
          },
        })
      })
      if (prefersReducedMotion()) return
      // headline reveals
      gsap.utils.toArray('.split:not(.hero-title):not(.beat .split)').forEach((h) => {
        gsap.from(h.querySelectorAll('.char'), {
          yPercent: 60,
          opacity: 0,
          stagger: 0.035,
          duration: 1.3,
          ease: 'expo.out',
          scrollTrigger: { trigger: h.closest('section'), start: 'top 55%', toggleActions: 'play none none reverse' },
        })
      })
      gsap.utils.toArray('[data-reveal]').forEach((el) => {
        gsap.from(el, {
          y: 40,
          opacity: 0,
          duration: 1.2,
          ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 92%', toggleActions: 'play none none reverse' },
        })
      })
      // parallax
      gsap.to('.hero-title', {
        scale: 1.04,
        opacity: 0,
        force3D: true,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: () => window.innerHeight * 0.56,
          end: () => window.innerHeight * 0.82,
          scrub: true,
          invalidateOnRefresh: true,
        },
      })
      gsap.fromTo(
        '.line',
        { xPercent: 6 },
        {
          xPercent: -4,
          ease: 'none',
          scrollTrigger: { trigger: '.close', start: 'top bottom', end: 'bottom bottom', scrub: true },
        },
      )
    }, root)

    return () => {
      ctx.revert()
      gsap.ticker.remove(raf)
      l?.destroy()
    }
  }, [])

  return lenis
}
