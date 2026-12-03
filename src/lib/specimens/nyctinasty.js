// Tuck. Many plants fold their leaves at night on their own internal clock.
// Nothing is blocked: the evening arrives and the plant closes.
import { W, H, ink, chance, halo, label } from './shared.js'

const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k))
const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`
const smooth = k => k * k * (3 - 2 * k)

export default function nyctinasty() {
  const rnd = chance(43)
  const stars = Array.from({ length: 90 }, () => [rnd(W), rnd(H * .7), rnd(.4, 1.5), rnd(7)])
  const fronds = [
    { x: 196, y: 440, tx: 104, ty: 138, bend: -54, n: 11, size: 40 },
    { x: 208, y: 440, tx: 300, ty: 108, bend: 62, n: 12, size: 42 },
    { x: 202, y: 444, tx: 206, ty: 58, bend: 18, n: 14, size: 36 },
  ]
  let hour = 18, goal = null, t = 0, held = 0
  // 0 = open and awake, 1 = folded asleep
  const sleep = () => hour >= 12 ? smooth(Math.min(1, Math.max(0, (hour - 17.5) / 4)))
    : 1 - smooth(Math.min(1, Math.max(0, (hour - 5) / 3)))

  const leaflet = (g, x, y, angle, len, shade, night) => {
    g.save(); g.translate(x, y); g.rotate(angle)
    const grad = g.createLinearGradient(0, 0, len, 0)
    grad.addColorStop(0, rgb(mix([28, 92, 74], [14, 40, 52], night)))
    grad.addColorStop(1, rgb(mix([150, 232, 170], [74, 126, 150], night * shade)))
    g.fillStyle = grad
    g.beginPath(); g.moveTo(0, 0)
    g.bezierCurveTo(len * .25, -len * .27, len * .8, -len * .22, len, 0)
    g.bezierCurveTo(len * .8, len * .22, len * .25, len * .27, 0, 0)
    g.fill()
    g.strokeStyle = 'rgba(238,240,232,.22)'; g.lineWidth = .7
    g.beginPath(); g.moveTo(1, 0); g.lineTo(len * .92, 0); g.stroke()
    g.restore()
  }

  const draw = g => {
    const night = sleep()
    const sky = g.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, rgb(mix([86, 134, 190], [6, 10, 24], night)))
    sky.addColorStop(1, rgb(mix([240, 188, 122], [14, 28, 34], night)))
    g.fillStyle = sky; g.fillRect(0, 0, W, H)
    for (const [x, y, r, p] of stars) {
      g.globalAlpha = night * (.5 + .5 * Math.sin(t * 1.4 + p))
      g.fillStyle = ink.bone; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill()
    }
    g.globalAlpha = 1
    // sun sets, moon rises
    halo(g, 326, 80 + night * 340, 70, '#ffd9a0', 1 - night)
    g.fillStyle = `rgba(255,232,190,${1 - night})`; g.beginPath(); g.arc(326, 80 + night * 340, 20, 0, 7); g.fill()
    halo(g, 70, 330 - night * 266, 52, '#bcd4ff', night * .8)
    g.fillStyle = `rgba(232,238,255,${night})`; g.beginPath(); g.arc(70, 330 - night * 266, 15, 0, 7); g.fill()

    fronds.forEach((f, k) => {
      const sway = Math.sin(t * .7 + k * 2) * 4 * (1 - night * .6)
      const droop = night * 16
      const p0 = [f.x, f.y], p1 = [(f.x + f.tx) / 2 + f.bend, (f.y + f.ty) / 2 + 10], p2 = [f.tx + sway, f.ty + droop]
      const at = u => [
        (1 - u) ** 2 * p0[0] + 2 * (1 - u) * u * p1[0] + u * u * p2[0],
        (1 - u) ** 2 * p0[1] + 2 * (1 - u) * u * p1[1] + u * u * p2[1],
      ]
      g.strokeStyle = rgb(mix([64, 124, 92], [34, 66, 74], night)); g.lineWidth = 2.6; g.lineCap = 'round'
      g.beginPath(); g.moveTo(...p0); g.quadraticCurveTo(...p1, ...p2); g.stroke()
      for (let i = 0; i < f.n; i++) {
        const u = .2 + i / f.n * .8
        const [x, y] = at(u), [nx, ny] = at(Math.min(1, u + .02))
        const along = Math.atan2(ny - y, nx - x)
        // the fold runs from the tip downwards, a little at a time
        const own = smooth(Math.min(1, Math.max(0, night * 1.5 - (1 - u) * .5)))
        const spread = 1.35 - own * .95
        const len = f.size * (1 - Math.abs(u - .55) * .7) * (1 - own * .12)
        const flutter = Math.sin(t * 1.9 + i * .8 + k) * .035 * (1 - own)
        for (const side of [-1, 1]) leaflet(g, x, y, // asleep, each pair hangs and closes toward the stem below it
        along + side * (spread + flutter) + own * side * 1.75, len, side < 0 ? 1 : .7, night)
      }
      leaflet(g, p2[0], p2[1], Math.atan2(p2[1] - p1[1], p2[0] - p1[0]), f.size * .6, 1, night)
    })
    const h = Math.floor(hour), m = Math.floor((hour - h) * 6) * 10
    const clock = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
    label(g, clock, 18, H - 22, { color: ink.bone, size: 15 })
    label(g, night > .85 ? 'folded for the night' : night > .1 ? 'settling' : 'open', W - 18, H - 22, { align: 'right', color: ink.bone })
  }

  return {
    warm: 1,
    step() {
      t += 1 / 60
      if (goal !== null) {
        hour = (hour + .09) % 24
        if (Math.abs(hour - goal) < .1) { hour = goal; goal = null; held = 240 }
      } else if (--held <= 0) hour = (hour + .012) % 24
    },
    draw,
    act() { goal = sleep() > .5 ? 9 : 22.5 },
    actionLabel: () => sleep() > .5 ? 'Bring morning' : 'Bring night',
    move(x) { goal = null; held = 200; hour = 12 + Math.min(1, Math.max(0, x / W)) * 11.9 },
    press(x) { this.move(x) },
    still() { hour = 18.9 },
  }
}
