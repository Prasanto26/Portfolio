import * as THREE from 'three'

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

export const rand = (() => {
  let s = 7
  return () => (s = (s * 16807) % 2147483647) / 2147483647
})()

export function glowTex() {
  return canvasTex(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, 'rgba(255,255,255,1)')
    r.addColorStop(0.2, 'rgba(255,235,170,.8)')
    r.addColorStop(1, 'rgba(255,200,90,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 128, 128)
  })
}

export function portraitTex(initials) {
  return canvasTex(400, 500, (g) => {
    const bg = g.createLinearGradient(0, 0, 400, 500)
    bg.addColorStop(0, '#e9d8b4')
    bg.addColorStop(1, '#8d6b45')
    g.fillStyle = bg
    g.fillRect(0, 0, 400, 500)
    g.strokeStyle = 'rgba(30,20,10,.45)'
    g.lineWidth = 3
    g.strokeRect(26, 26, 348, 448)
    g.beginPath()
    g.arc(200, 230, 130, 0, 7)
    g.stroke()
    g.fillStyle = '#1c1630'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '800 140px "Figtree Variable", sans-serif'
    g.fillText(initials, 200, 236)
    g.font = '600 26px "Figtree Variable", sans-serif'
    g.fillText('PRASANTO MAHATO', 200, 430)
  })
}

export function screenTex() {
  return canvasTex(640, 400, (g) => {
    g.fillStyle = '#161b26'
    g.fillRect(0, 0, 640, 400)
    g.fillStyle = '#222836'
    g.fillRect(0, 0, 640, 34)
    g.fillRect(0, 34, 56, 366)
    for (const [x, c] of [
      [20, '#e06c60'],
      [40, '#dcae4a'],
      [60, '#6cb36a'],
    ]) {
      g.fillStyle = c
      g.beginPath()
      g.arc(x, 17, 6, 0, 7)
      g.fill()
    }
    g.font = '19px ui-monospace, Menlo, monospace'
    const code = [
      [
        ['#c792ea', 'public class '],
        ['#ffcb6b', 'Prasanto'],
        ['#d6deeb', ' {'],
      ],
      [
        ['#c792ea', '  String '],
        ['#d6deeb', 'focus ='],
        ['#c3e88d', ' "Full Stack Java"'],
        ['#d6deeb', ';'],
      ],
      [],
      [
        ['#c792ea', '  void '],
        ['#82aaff', 'build'],
        ['#d6deeb', '() {'],
      ],
      [
        ['#82aaff', '    design'],
        ['#d6deeb', '(database);'],
      ],
      [
        ['#82aaff', '    write'],
        ['#d6deeb', '(restApi);'],
      ],
      [
        ['#82aaff', '    connect'],
        ['#d6deeb', '(react);'],
      ],
      [['#d6deeb', '  }']],
      [['#d6deeb', '}']],
    ]
    code.forEach((line, i) => {
      g.fillStyle = '#566178'
      g.fillText(String(i + 1), 24, 74 + i * 33)
      let x = 72
      for (const [c, t] of line) {
        g.fillStyle = c
        g.fillText(t, x, 74 + i * 33)
        x += g.measureText(t).width
      }
    })
  })
}

export function spineTex(label, color) {
  return canvasTex(64, 256, (g) => {
    g.fillStyle = color
    g.fillRect(0, 0, 64, 256)
    g.fillStyle = 'rgba(255,240,200,.75)'
    g.fillRect(0, 14, 64, 4)
    g.fillRect(0, 238, 64, 4)
    g.translate(32, 128)
    g.rotate(-Math.PI / 2)
    g.fillStyle = '#e9ddbd'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '600 27px Georgia, serif'
    g.fillText(label, 0, 2, 200)
  })
}
