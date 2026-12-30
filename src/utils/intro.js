import gsap from 'gsap'
import { store } from '../store/scrollStore'

/** Galaxy condenses into the name, then the solid headline takes over. */
export function playIntro(flash, quick) {
  gsap.fromTo(store, { intro: 0 }, { intro: 1, duration: quick ? 0 : 3, ease: 'power2.inOut' })
  gsap.fromTo('.hero-title .char', { opacity: 0 }, { opacity: 1, duration: 0.5, delay: quick ? 0 : 3.3 })
  if (!quick)
    gsap.fromTo(
      flash,
      { opacity: 0, xPercent: 60 },
      {
        keyframes: [
          { opacity: 1, xPercent: 0, duration: 0.5 },
          { opacity: 0, xPercent: -30, duration: 0.7 },
        ],
        delay: 2.8,
      },
    )
  gsap.fromTo('.hero-meta, .top', { opacity: 0 }, { opacity: 1, duration: 1, delay: quick ? 0 : 3.4 })
}
