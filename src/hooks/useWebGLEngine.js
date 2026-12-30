import { useEffect, useState } from 'react'

/** Loads the 3D engine after first paint. The page still works if WebGL fails. */
export default function useWebGLEngine(canvas, fade, root) {
  const [ready, setReady] = useState(false)
  const [noGL, setNoGL] = useState(false)

  // WebGL: loaded after first paint; content still works if it fails.
  useEffect(() => {
    let dispose,
      dead = false
    ;(async () => {
      try {
        await document.fonts.load('800 100px "Figtree Variable"')
        const { createEngine } = await import('../three/core/engine')
        if (dead) return
        dispose = await createEngine(canvas.current, {
          fade: () => fade.current,
          nodes: () => root.current.querySelectorAll('.node'),
          title: () => root.current.querySelector('.hero-title'),
          dot: () => root.current.querySelector('.dot'),
        })
      } catch (e) {
        console.warn('3D disabled:', e)
        setNoGL(true)
      }
      if (dead) dispose?.()
      else setReady(true)
    })()
    return () => {
      dead = true
      dispose?.()
    }
  }, [])

  return { ready, noGL }
}
