// Furnace. Echolocation: only what a call reaches sends something back. The places behind
// those surfaces are not "clear". They are unknown, and they are drawn that way.
import { W, H, ink, chance, ground, halo, label } from './shared.js'

const RAYS = 420

export default function echo() {
  const rnd = chance(57)
  const walls = []
  const rock = (cx, cy, r, sides, turn) => {
    const pts = Array.from({ length: sides }, (_, i) => {
      const a = turn + i / sides * Math.PI * 2, d = r * rnd(.72, 1.18)
      return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]
    })
    pts.forEach((p, i) => walls.push([p, pts[(i + 1) % sides]]))
    return pts
  }
  const rocks = [rock(112, 222, 40, 7, .3), rock(284, 184, 50, 8, 1.1), rock(190, 100, 32, 6, .8), rock(76, 82, 26, 5, 2), rock(322, 300, 28, 6, .5), rock(176, 262, 17, 5, 1)]
  const frame = [[[6, 6], [W - 6, 6]], [[W - 6, 6], [W - 6, H - 6]], [[W - 6, H - 6], [6, H - 6]], [[6, H - 6], [6, 6]]]
  const all = walls.concat(frame)

  let ex = W * .5, ey = H - 52, radius = 0, t = 0, steered = 0
  let hits = []
  const heard = []
  const cast = () => {
    hits = []
    for (let i = 0; i < RAYS; i++) {
      const a = i / RAYS * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a)
      let best = 1e4
      for (const [[x1, y1], [x2, y2]] of all) {
        const sx = x2 - x1, sy = y2 - y1, den = dx * sy - dy * sx
        if (Math.abs(den) < 1e-6) continue
        const d = ((x1 - ex) * sy - (y1 - ey) * sx) / den, u = ((x1 - ex) * dy - (y1 - ey) * dx) / den
        if (d > 0 && u >= 0 && u <= 1 && d < best) best = d
      }
      hits.push({ d: best, x: ex + dx * best, y: ey + dy * best, done: false })
    }
  }
  cast()

  const step = () => {
    t += 1 / 60
    radius += 3.1
    for (const h of hits) if (!h.done && h.d <= radius) {
      h.done = true
      if (h.x > 12 && h.x < W - 12 && h.y > 12 && h.y < H - 12) heard.push({ x: h.x, y: h.y, age: 0 })
    }
    for (let i = heard.length - 1; i >= 0; i--) if (++heard[i].age > 420) heard.splice(i, 1)
    if (radius > 500) {
      radius = 0
      if (--steered < 0) { ex = W * .5 + Math.sin(t * .23) * 130; ey = H - 56 + Math.cos(t * .31) * 14 }
      cast()
    }
  }

  const draw = g => {
    ground(g)
    // what has been reached right now
    g.save()
    g.beginPath()
    hits.forEach((h, i) => {
      const d = Math.min(h.d, radius), a = i / RAYS * Math.PI * 2
      const x = ex + Math.cos(a) * d, y = ey + Math.sin(a) * d
      g[i ? 'lineTo' : 'moveTo'](x, y)
    })
    g.closePath()
    const lit = g.createRadialGradient(ex, ey, 0, ex, ey, Math.max(60, radius))
    lit.addColorStop(0, 'rgba(111,168,255,.20)'); lit.addColorStop(1, 'rgba(111,168,255,.035)')
    g.fillStyle = lit; g.fill()
    g.clip()
    g.strokeStyle = 'rgba(160,200,255,.5)'; g.lineWidth = 1.4
    for (const back of [0, 26, 52]) if (radius - back > 0) { g.globalAlpha = 1 - back / 70; g.beginPath(); g.arc(ex, ey, radius - back, 0, 7); g.stroke() }
    g.restore()
    // echoes remembered
    for (const e of heard) {
      const fade = 1 - e.age / 420
      g.fillStyle = e.age < 26 ? ink.bone : `rgba(104,224,193,${fade})`
      g.beginPath(); g.arc(e.x, e.y, e.age < 26 ? 2.1 : 1.5, 0, 7); g.fill()
      if (e.age < 12) halo(g, e.x, e.y, 9, ink.glow, .5)
    }
    // the unknown: hatched, never marked as fine
    g.save()
    g.beginPath()
    for (const pts of rocks) { pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath() }
    g.clip()
    g.strokeStyle = 'rgba(242,180,90,.34)'; g.lineWidth = 1
    for (let x = -H; x < W; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + H, H); g.stroke() }
    g.restore()
    label(g, 'not sure yet', 284, 184, { align: 'center', color: ink.pollen, size: 10 })
    label(g, 'not sure yet', 112, 222, { align: 'center', color: ink.pollen, size: 10 })
    halo(g, ex, ey, 22, ink.morpho, .9)
    g.fillStyle = ink.bone; g.beginPath(); g.arc(ex, ey, 4.5, 0, 7); g.fill()
    label(g, 'no echo is not the same as all clear', W / 2, H - 16, { align: 'center', size: 10 })
  }

  const place = (x, y) => { ex = Math.min(W - 20, Math.max(20, x)); ey = Math.min(H - 20, Math.max(20, y)); radius = 0; steered = 3; cast() }
  return {
    warm: 125,
    step,
    draw,
    act() { place(rnd(40, W - 40), rnd(300, H - 40)) },
    actionLabel: () => 'Call from elsewhere',
    press: place,
  }
}
