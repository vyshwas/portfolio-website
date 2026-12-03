// Munim. A cell membrane decides what gets in. Payments under the limit pass through a
// channel; anything larger waits at the surface until a person says yes.
import { W, H, ink, chance, ground, halo, label } from './shared.js'

const LIMITS = [500, 1200, 3000]
const AMOUNTS = [80, 150, 240, 320, 460, 640, 900, 1120, 1850, 2600]
const cx = W * .5, cy = H * .52, R = 112
const CHANNELS = 7

export default function membrane() {
  const rnd = chance(31)
  let level = 0, t = 0, wait = 0
  const grains = []
  const gate = k => k / CHANNELS * Math.PI * 2 - Math.PI / 2 + t * .045
  const spawn = () => {
    const a = rnd(Math.PI * 2)
    grains.push({
      x: cx + Math.cos(a) * 250, y: cy + Math.sin(a) * 260, vx: 0, vy: 0,
      amount: AMOUNTS[Math.floor(rnd(AMOUNTS.length))], state: 'coming', age: 0, k: Math.floor(rnd(CHANNELS)), seed: rnd(7),
    })
  }
  const step = () => {
    t += 1 / 60
    if (--wait <= 0 && grains.length < 13) { spawn(); wait = 34 }
    for (let i = grains.length - 1; i >= 0; i--) {
      const p = grains[i]
      p.age++
      const allowed = p.amount <= LIMITS[level]
      const a = gate(p.k)
      let tx, ty
      if (p.state === 'in') {
        tx = cx + Math.cos(p.seed + t * .25) * (R * .52) * (.3 + (p.seed % 1) * .7)
        ty = cy + Math.sin(p.seed * 2 + t * .31) * (R * .52) * (.3 + (p.seed % 1) * .7)
      } else {
        const stand = allowed ? R + 12 : R + 28 + (p.seed * 11 % 30) + Math.sin(t * 2 + p.seed) * 4
        const aside = allowed ? a : a + (p.seed % 1 - .5) * .75
        tx = cx + Math.cos(aside) * stand; ty = cy + Math.sin(aside) * stand
      }
      p.vx = p.vx * .86 + (tx - p.x) * .006
      p.vy = p.vy * .86 + (ty - p.y) * .006
      p.x += p.vx; p.y += p.vy
      const near = Math.hypot(p.x - tx, p.y - ty) < 9
      if (p.state === 'coming' && near) p.state = allowed ? 'in' : 'held'
      else if (p.state === 'held' && allowed) p.state = 'in'
      // a held payment that nobody approves is dropped, not spent
      if ((p.state === 'in' && p.age > 620) || (p.state === 'held' && p.age > 780)) grains.splice(i, 1)
    }
  }
  const draw = g => {
    ground(g)
    halo(g, cx, cy, R * 1.5, '#1c5c55', .55)
    // the two lipid layers, parted at each channel
    for (let i = 0; i < 128; i++) {
      const a = i / 128 * Math.PI * 2 + t * .045
      let open = false
      for (let k = 0; k < CHANNELS; k++) if (Math.abs(Math.atan2(Math.sin(a - gate(k)), Math.cos(a - gate(k)))) < .11) open = true
      if (open) continue
      const wob = Math.sin(a * 5 + t * 1.4) * 3.2 + Math.sin(a * 3 - t) * 2
      const c = Math.cos(a), s = Math.sin(a)
      for (const [r, dir] of [[R + 8 + wob, -1], [R - 8 + wob, 1]]) {
        g.strokeStyle = 'rgba(104,224,193,.35)'; g.lineWidth = 1
        g.beginPath(); g.moveTo(cx + c * r, cy + s * r); g.lineTo(cx + c * (r + dir * 7), cy + s * (r + dir * 7)); g.stroke()
        g.fillStyle = ink.glow; g.globalAlpha = .8
        g.beginPath(); g.arc(cx + c * r, cy + s * r, 2.3, 0, 7); g.fill(); g.globalAlpha = 1
      }
    }
    for (let k = 0; k < CHANNELS; k++) {
      const a = gate(k)
      for (const side of [-.12, .12]) {
        g.strokeStyle = ink.morpho; g.lineWidth = 5; g.lineCap = 'round'
        g.beginPath(); g.moveTo(cx + Math.cos(a + side) * (R - 10), cy + Math.sin(a + side) * (R - 10))
        g.lineTo(cx + Math.cos(a + side) * (R + 10), cy + Math.sin(a + side) * (R + 10)); g.stroke()
      }
    }
    for (const p of grains) {
      const r = 3.5 + Math.sqrt(p.amount) * .16
      const color = p.state === 'held' ? ink.pollen : p.state === 'in' ? ink.glow : ink.bone
      halo(g, p.x, p.y, r * 3.2, color, p.state === 'held' ? .75 : .45)
      g.fillStyle = color; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill()
      if (p.state !== 'in') label(g, '₹' + p.amount, p.x, p.y - r - 9, { align: 'center', color, size: 10 })
    }
    label(g, `passes up to ₹${LIMITS[level]}`, cx, cy - 6, { align: 'center', color: ink.bone, size: 12 })
    label(g, 'the rest waits for you', cx, cy + 12, { align: 'center', size: 10 })
    label(g, 'illustrative amounts', W - 12, H - 14, { align: 'right', size: 9 })
  }
  return {
    warm: 420,
    step,
    draw,
    act() { level = (level + 1) % LIMITS.length },
    actionLabel: () => 'Change the limit',
    press() { level = (level + 1) % LIMITS.length },
  }
}
