// Nocturne. An orb web on springs. Cut a thread and its neighbours take the load:
// the damage stays where it happened and the rest keeps holding.
import { W, H, ink, chance, ground, halo, label } from './shared.js'

const SPOKES = 17, RINGS = 12

export default function web() {
  const rnd = chance(19)
  const cx = W * .5, cy = H * .46
  const nodes = [], threads = []
  const node = (x, y, pinned) => nodes.push({ x, y, px: x, py: y, pinned }) - 1
  const link = (a, b, silk) => threads.push({ a, b, silk, rest: Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y) * .985, cut: 0 })
  const hub = node(cx, cy)
  const grid = []
  for (let s = 0; s < SPOKES; s++) {
    const angle = s / SPOKES * Math.PI * 2 + rnd(-.07, .07)
    const reach = 178 + rnd(-14, 20)
    grid.push([])
    for (let r = 1; r <= RINGS; r++) {
      const d = reach * (r / RINGS) ** .92 + rnd(-2.5, 2.5)
      const i = node(cx + Math.cos(angle) * d, cy + Math.sin(angle) * d * 1.03, r === RINGS)
      grid[s].push(i)
      link(r === 1 ? hub : grid[s][r - 2], i, false)
    }
  }
  for (let r = 0; r < RINGS - 1; r++)
    for (let s = 0; s < SPOKES; s++) link(grid[s][r], grid[(s + 1) % SPOKES][r], true)

  let t = 0, broken = 0
  const cut = i => {
    const th = threads[i]
    if (!th || th.cut) return
    th.cut = 1
    broken++
    for (const k of [th.a, th.b]) if (!nodes[k].pinned) { nodes[k].px += rnd(-3, 3); nodes[k].py -= 2.5 }
  }
  const nearest = (x, y) => {
    let best = -1, dist = 18
    threads.forEach((th, i) => {
      if (th.cut) return
      const m = Math.hypot((nodes[th.a].x + nodes[th.b].x) / 2 - x, (nodes[th.a].y + nodes[th.b].y) / 2 - y)
      if (m < dist) { dist = m; best = i }
    })
    return best
  }

  return {
    warm: 60,
    step() {
      t += 1 / 60
      const wind = Math.sin(t * .8) * .010 + Math.sin(t * 2.1) * .005
      for (const n of nodes) {
        if (n.pinned) continue
        const vx = (n.x - n.px) * .965, vy = (n.y - n.py) * .965
        n.px = n.x; n.py = n.y
        n.x += vx + wind; n.y += vy + .006
      }
      for (let pass = 0; pass < 6; pass++) for (const th of threads) {
        if (th.cut) continue
        const a = nodes[th.a], b = nodes[th.b]
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1
        // silk only pulls; it cannot push
        if (d <= th.rest) continue
        const k = (d - th.rest) / d * .5
        if (!a.pinned) { a.x += dx * k; a.y += dy * k }
        if (!b.pinned) { b.x -= dx * k; b.y -= dy * k }
      }
    },
    draw(g) {
      ground(g)
      halo(g, cx, cy, 190, '#274a7a', .4)
      g.lineCap = 'round'
      threads.forEach((th, i) => {
        if (th.cut) return
        const a = nodes[th.a], b = nodes[th.b]
        const shimmer = .5 + .5 * Math.sin(t * 1.3 + (a.x + a.y) * .035)
        g.strokeStyle = shimmer > .86 ? `rgba(242,180,90,${.3 + shimmer * .45})` : `rgba(160,200,255,${(th.silk ? .22 : .34) + shimmer * .34})`
        g.lineWidth = th.silk ? .8 : 1.15
        g.beginPath(); g.moveTo(a.x, a.y)
        g.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + (th.silk ? 2.4 : 0), b.x, b.y)
        g.stroke()
        if (th.silk && i % 7 === 0) {
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + 1.2
          halo(g, mx, my, 6 + shimmer * 3, ink.morpho, .55)
          g.fillStyle = ink.bone; g.beginPath(); g.arc(mx, my, 1.25, 0, 7); g.fill()
        }
      })
      halo(g, nodes[hub].x, nodes[hub].y, 18, ink.pollen, .8)
      g.fillStyle = ink.pollen; g.beginPath(); g.arc(nodes[hub].x, nodes[hub].y, 3, 0, 7); g.fill()
      label(g, broken ? `${broken} thread${broken > 1 ? 's' : ''} cut · the web still holds` : 'touch a thread to cut it', W / 2, H - 18, { align: 'center' })
    },
    act() {
      const live = threads.map((th, i) => th.silk && !th.cut ? i : -1).filter(i => i >= 0)
      for (let k = 0; k < 3 && live.length; k++) cut(live.splice(Math.floor(rnd(live.length)), 1)[0])
    },
    actionLabel: () => 'Cut threads',
    press(x, y) { cut(nearest(x, y)) },
    move(x, y, down) { if (down) cut(nearest(x, y)) },
  }
}
