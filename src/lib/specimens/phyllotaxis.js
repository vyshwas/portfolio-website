// The Whole Fruit. Each seed turns 137.5 degrees from the last and the head packs itself.
// One number, no decoration. Nudge it and the order falls into spokes.
import { W, H, ink, ground, halo, label } from './shared.js'

const GOLDEN = 137.508, SEEDS = 620

export default function phyllotaxis() {
  let angle = GOLDEN, goal = null, t = 0, idle = 0, phase = 0
  const draw = g => {
    ground(g)
    const cx = W * .5, cy = H * .48
    halo(g, cx, cy, 210, '#6b3a12', .55)
    const grow = .5 + .5 * Math.min(1, t / 2.4)
    for (let i = SEEDS - 1; i >= 0; i--) {
      const a = i * angle * Math.PI / 180 + t * .02
      const d = 7.1 * Math.sqrt(i) * grow
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d
      const k = i / SEEDS
      const pulse = Math.sin(t * 1.4 - k * 11) * .5 + .5
      const r = (1.6 + k * 4) * (.9 + pulse * .16)
      g.save(); g.translate(x, y); g.rotate(a)
      g.fillStyle = `hsl(${18 + k * 34 + pulse * 6} ${78 - k * 6}% ${32 + k * 28 + pulse * 7}%)`
      g.beginPath(); g.ellipse(0, 0, r * 1.18, r * .92, 0, 0, 7); g.fill()
      g.fillStyle = 'rgba(255,246,220,.5)'
      g.beginPath(); g.ellipse(-r * .3, -r * .25, r * .3, r * .22, 0, 0, 7); g.fill()
      g.restore()
    }
    const exact = Math.abs(angle - GOLDEN) < .02
    label(g, angle.toFixed(2) + '°', 18, H - 20, { color: ink.bone, size: 15 })
    label(g, exact ? 'every seed has room' : 'gaps open into spokes', W - 18, H - 20, { align: 'right', color: exact ? ink.glow : ink.pollen })
  }
  return {
    warm: 200,
    step() {
      t += 1 / 60
      if (goal !== null) {
        angle += (goal - angle) * .05
        if (Math.abs(goal - angle) < .004) { angle = goal; goal = null }
      } else if (++idle > 420) {
        // now and then it drifts off the number and finds its way back
        phase += 1 / 60
        angle = GOLDEN + Math.sin(phase * .55) ** 3 * .42
      }
    },
    draw,
    act() { idle = 0; phase = 0; goal = Math.abs(angle - GOLDEN) < .02 ? 137.1 : GOLDEN },
    actionLabel: () => Math.abs(angle - GOLDEN) < .02 ? 'Nudge the angle' : 'Return to 137.5°',
    move(x) { idle = 0; phase = 0; goal = null; angle = GOLDEN + (x / W - .5) * 1.1; if (Math.abs(angle - GOLDEN) < .03) angle = GOLDEN },
    press(x) { this.move(x) },
  }
}
