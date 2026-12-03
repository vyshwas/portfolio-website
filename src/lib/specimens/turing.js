// Gamut. Reaction-diffusion (Gray-Scott), the family of rules Turing proposed for animal
// coats. One small system of numbers, many coats; each with its own palette.
import { W, H, chance, label, ink } from './shared.js'

const GW = 132, GH = 138
const coats = [
  { name: 'coral', f: .0545, k: .062, ramp: [[9, 15, 20], [20, 70, 96], [104, 224, 193], [238, 240, 232]] },
  { name: 'spots', f: .030, k: .062, ramp: [[18, 12, 10], [112, 44, 22], [242, 180, 90], [255, 238, 204]] },
  { name: 'maze', f: .029, k: .057, ramp: [[10, 10, 28], [44, 52, 140], [111, 168, 255], [232, 240, 255]] },
]

export default function turing() {
  const rnd = chance(71)
  let a = new Float32Array(GW * GH), b = new Float32Array(GW * GH)
  let na = new Float32Array(GW * GH), nb = new Float32Array(GW * GH)
  let coat = 0
  const layer = document.createElement('canvas')
  layer.width = GW; layer.height = GH
  const lg = layer.getContext('2d')
  const image = lg.createImageData(GW, GH)

  const drop = (x, y, r = 4) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const px = (x + dx + GW) % GW, py = (y + dy + GH) % GH
      if (dx * dx + dy * dy <= r * r) b[py * GW + px] = .9
    }
  }
  const seed = () => {
    a.fill(1); b.fill(0)
    for (let i = 0; i < 22; i++) drop(Math.floor(rnd(GW)), Math.floor(rnd(GH)), 3)
  }
  seed()

  const iterate = () => {
    const { f, k } = coats[coat]
    for (let y = 0; y < GH; y++) {
      const up = (y === 0 ? GH - 1 : y - 1) * GW, down = (y === GH - 1 ? 0 : y + 1) * GW, row = y * GW
      for (let x = 0; x < GW; x++) {
        const l = x === 0 ? GW - 1 : x - 1, r = x === GW - 1 ? 0 : x + 1, i = row + x
        const A = a[i], B = b[i]
        const lapA = (a[row + l] + a[row + r] + a[up + x] + a[down + x]) * .2 + (a[up + l] + a[up + r] + a[down + l] + a[down + r]) * .05 - A
        const lapB = (b[row + l] + b[row + r] + b[up + x] + b[down + x]) * .2 + (b[up + l] + b[up + r] + b[down + l] + b[down + r]) * .05 - B
        const abb = A * B * B
        na[i] = A + lapA - abb + f * (1 - A)
        nb[i] = B + lapB * .5 + abb - (k + f) * B
      }
    }
    ;[a, na] = [na, a]; [b, nb] = [nb, b]
  }

  const draw = g => {
    const ramp = coats[coat].ramp, d = image.data
    for (let i = 0; i < GW * GH; i++) {
      const v = Math.min(.999, Math.max(0, b[i] * 2.7)) * 3
      const s = v | 0, u = v - s
      for (let c = 0; c < 3; c++) d[i * 4 + c] = ramp[s][c] + (ramp[s + 1][c] - ramp[s][c]) * u
      d[i * 4 + 3] = 255
    }
    lg.putImageData(image, 0, 0)
    g.imageSmoothingEnabled = true
    g.imageSmoothingQuality = 'high'
    g.drawImage(layer, 0, 0, W, H)
    // the coat's own palette, read straight off the rule
    ramp.forEach((c, i) => {
      g.fillStyle = `rgb(${c})`
      g.fillRect(14 + i * 26, H - 36, 26, 22)
    })
    g.strokeStyle = 'rgba(238,240,232,.5)'; g.lineWidth = 1; g.strokeRect(14, H - 36, 104, 22)
    g.fillStyle = 'rgba(10,15,16,.7)'; g.fillRect(W - 132, H - 36, 118, 22)
    label(g, coats[coat].name + ' coat', W - 22, H - 25, { align: 'right', color: ink.bone })
  }

  return {
    warm: 340,
    step() { for (let i = 0; i < 7; i++) iterate() },
    draw,
    act() { coat = (coat + 1) % coats.length; seed(); for (let i = 0; i < 260; i++) iterate() },
    actionLabel: () => 'Grow another coat',
    press(x, y) { drop(Math.floor(x / W * GW), Math.floor(y / H * GH)) },
    move(x, y, down) { if (down) this.press(x, y) },
  }
}
