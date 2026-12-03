// Awara. A slime-mould model (after Jeff Jones's agent rules): thousands of simple walkers
// follow and lay a trail, so routes between stops thicken, and re-form when one is blocked.
import { W, H, ink, chance, ground, halo, label } from './shared.js'

const GW = 160, GH = 168, N = 3600, S = W / GW
const stops = [
  { name: 'Amber Fort', x: 78, y: 28 },
  { name: 'Hawa Mahal', x: 122, y: 70 },
  { name: 'Johri Bazaar', x: 104, y: 116 },
  { name: 'Tapri Central', x: 56, y: 140 },
  { name: 'City Palace', x: 38, y: 82 },
]
const CROWD = 2

export default function physarum() {
  const rnd = chance(7)
  let trail = new Float32Array(GW * GH), next = new Float32Array(GW * GH)
  const ax = new Float32Array(N), ay = new Float32Array(N), ah = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    const s = stops[i % stops.length], a = rnd(7), d = rnd(16)
    ax[i] = s.x + Math.cos(a) * d; ay[i] = s.y + Math.sin(a) * d; ah[i] = rnd(7)
  }
  let crowded = false
  const layer = document.createElement('canvas')
  layer.width = GW; layer.height = GH
  const lg = layer.getContext('2d')
  const image = lg.createImageData(GW, GH)

  const blocked = (x, y) => crowded && (x - stops[CROWD].x) ** 2 + (y - stops[CROWD].y) ** 2 < 190
  const sense = (x, y, h) => {
    const px = (x + Math.cos(h) * 11) | 0, py = (y + Math.sin(h) * 11) | 0
    if (px < 0 || py < 0 || px >= GW || py >= GH || blocked(px, py)) return -1
    return trail[py * GW + px]
  }
  const step = () => {
    for (let i = 0; i < N; i++) {
      let x = ax[i], y = ay[i], h = ah[i]
      const f = sense(x, y, h), l = sense(x, y, h - .5), r = sense(x, y, h + .5)
      if (f >= l && f >= r) { /* keep going */ } else if (l > r) h -= .42
      else if (r > l) h += .42
      else h += rnd(1) < .5 ? .42 : -.42
      const nx = x + Math.cos(h), ny = y + Math.sin(h)
      if (nx < 2 || ny < 2 || nx > GW - 3 || ny > GH - 3 || blocked(nx, ny)) h = rnd(7)
      else { x = nx; y = ny; trail[(y | 0) * GW + (x | 0)] += .9 }
      // a few walkers set out afresh from a stop, so every stop stays reached for
      if (rnd(1) < .004) {
        const s = stops[(rnd(stops.length)) | 0]
        if (!blocked(s.x, s.y)) { x = s.x; y = s.y; h = rnd(7) }
      }
      ax[i] = x; ay[i] = y; ah[i] = h
    }
    for (let k = 0; k < stops.length; k++) {
      if (crowded && k === CROWD) continue
      const s = stops[k]
      for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) trail[(s.y + dy) * GW + s.x + dx] += 2.4 * Math.max(0, 1 - Math.hypot(dx, dy) / 6.5)
    }
    for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) {
      const i = y * GW + x
      next[i] = blocked(x, y) ? 0 : (trail[i] * 3 + trail[i - 1] + trail[i + 1] + trail[i - GW] + trail[i + GW]
        + (trail[i - GW - 1] + trail[i - GW + 1] + trail[i + GW - 1] + trail[i + GW + 1]) * .5) / 9 * .9
    }
    ;[trail, next] = [next, trail]
  }

  const draw = g => {
    ground(g)
    const d = image.data
    for (let i = 0; i < GW * GH; i++) {
      const v = Math.min(1, Math.sqrt(trail[i] / 14))
      const hot = Math.max(0, v - .6) * 2.5
      d[i * 4] = 30 + 90 * hot + 40 * v
      d[i * 4 + 1] = 190 + 50 * hot
      d[i * 4 + 2] = 160 + 40 * hot
      d[i * 4 + 3] = Math.max(0, v - .12) * 270
    }
    lg.putImageData(image, 0, 0)
    g.save()
    g.globalCompositeOperation = 'lighter'
    g.imageSmoothingQuality = 'high'
    g.drawImage(layer, 0, 0, W, H)
    g.restore()
    stops.forEach((s, k) => {
      const off = crowded && k === CROWD
      const x = s.x * S, y = s.y * S
      halo(g, x, y, off ? 46 : 24, off ? ink.ember : ink.pollen, off ? .5 : .7)
      g.fillStyle = off ? ink.ember : ink.pollen
      g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill()
      if (off) {
        g.strokeStyle = ink.ember; g.setLineDash([3, 5]); g.beginPath(); g.arc(x, y, 34, 0, 7); g.stroke(); g.setLineDash([])
      }
      label(g, off ? s.name + ' · crowded' : s.name, x, y - 15, { align: 'center', color: off ? ink.pollen : ink.bone, size: 10 })
    })
  }

  return {
    warm: 460,
    step() { step() },
    draw,
    act() { crowded = !crowded },
    actionLabel: () => crowded ? 'Clear the crowd' : 'Crowd a stop',
    press(x, y) { if (Math.hypot(x - stops[CROWD].x * S, y - stops[CROWD].y * S) < 60) crowded = !crowded },
  }
}
