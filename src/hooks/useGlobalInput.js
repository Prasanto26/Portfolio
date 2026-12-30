import { useEffect } from 'react'
import { store } from '../store/scrollStore'

/** Pointer tracking for parallax and the headline spotlight, plus Escape to close overlays. */
export default function useGlobalInput(root, onEscape) {
  useEffect(() => {
    const move = (e) => {
      store.pointer.moved = true
      store.pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      store.pointer.y = (e.clientY / window.innerHeight) * 2 - 1
      // the cursor punches a soft hole in the headline
      const h = root.current?.querySelector('.hero-title')
      if (h) {
        const r = h.getBoundingClientRect()
        h.style.setProperty('--mx', `${e.clientX - r.left}px`)
        h.style.setProperty('--my', `${e.clientY - r.top}px`)
      }
    }
    window.addEventListener('pointermove', move, { passive: true })
    const esc = (e) => {
      if (e.key === 'Escape') onEscape()
    }
    window.addEventListener('keydown', esc)

    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('keydown', esc)
    }
  }, [])
}
