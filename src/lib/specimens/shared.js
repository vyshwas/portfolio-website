// Shared vocabulary for the living specimens: one palette, one size, seeded chance.
export const W = 400
export const H = 420

export const ink = {
  night: '#0b1210',
  deep: '#14211d',
  bone: '#e9ece4',
  morpho: '#8fc4ff',
  glow: '#68e0c1',
  pollen: '#f2c779',
  ember: '#e8824a',
  dim: 'rgba(233, 236, 228, .46)',
}

export function chance(seed) {
  let s = seed % 2147483647 || 1
  return (a = 1, b) => {
    s = (s * 48271) % 2147483647
    const r = (s - 1) / 2147483646
    return b === undefined ? r * a : a + r * (b - a)
  }
}

export function ground(g) {
  const grad = g.createRadialGradient(W * .5, H * .42, 20, W * .5, H * .5, H * .78)
  grad.addColorStop(0, ink.deep)
  grad.addColorStop(1, ink.night)
  g.fillStyle = grad
  g.fillRect(0, 0, W, H)
}

export function halo(g, x, y, r, color, alpha = .5) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r)
  grad.addColorStop(0, color)
  grad.addColorStop(1, 'transparent')
  g.save()
  g.globalAlpha = alpha
  g.globalCompositeOperation = 'lighter'
  g.fillStyle = grad
  g.beginPath()
  g.arc(x, y, r, 0, 7)
  g.fill()
  g.restore()
}

export function label(g, text, x, y, { color = ink.dim, align = 'left', size = 11 } = {}) {
  g.font = `500 ${size}px "JetBrains Mono", ui-monospace, monospace`
  g.textAlign = align
  g.textBaseline = 'middle'
  g.fillStyle = color
  g.fillText(text, x, y)
}
