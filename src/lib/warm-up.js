import { makers, W, H } from './specimens/index.js'

// The first time Chrome meets a new kind of drawing (a rounded film frame, a card shadow, a
// gradient) it stops the whole page to prepare it, which showed up as pauses while scrolling.
// So, while the opening plays, an invisible copy of the page is passed over the screen once:
// everything is prepared by the time anyone scrolls. The copy is removed straight afterwards.
const SECTIONS = ['about', 'experiments', 'how-i-work', 'wrapped', 'contact']
const FRONT = 'awara' // the specimen that is alive when the work section first appears
const MIN = 90, MAX = 420 // ms a screenful stays

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
const frame = () => new Promise(resolve => requestAnimationFrame(resolve))

function copyOf(section) {
  const copy = section.cloneNode(true)
  for (const el of [copy, ...copy.querySelectorAll('[id]')]) el.removeAttribute('id')
  for (const film of copy.querySelectorAll('video')) film.removeAttribute('src')
  for (const canvas of copy.querySelectorAll('canvas')) canvas.remove()
  for (const image of copy.querySelectorAll('img')) image.loading = 'eager'
  // parts still waiting for their entrance are hidden; the copy shows them as they will be
  for (const el of copy.querySelectorAll('.hw-habit, .hw-law')) el.removeAttribute('style')
  for (const el of copy.querySelectorAll('.hw-law')) el.classList.add('is-live')
  return copy
}

// Chrome is ready for the next screenful once frames arrive on time again.
async function settled() {
  const from = performance.now()
  await wait(MIN)
  let calm = 0, last = await frame()
  while (calm < 3 && last - from < MAX) {
    const now = await frame()
    calm = now - last < 40 ? calm + 1 : 0
    last = now
  }
}

function drawFront(strip) {
  const image = strip.querySelector(`[data-project='${FRONT}'] .specimen img`)
  if (!image) return
  const canvas = document.createElement('canvas')
  canvas.width = image.clientWidth
  canvas.height = image.clientHeight
  canvas.dataset.live = 'true'
  const g = canvas.getContext('2d')
  const scale = Math.max(canvas.width / W, canvas.height / H)
  g.setTransform(scale, 0, 0, scale, 0, 0)
  const organism = makers[FRONT]()
  organism.still?.()
  organism.step()
  organism.draw(g)
  image.after(canvas)
}

export async function warmUp() {
  await document.fonts.ready
  const idle = () => window.scrollY === 0 && !document.hidden
  if (!idle()) return
  const ghost = document.createElement('div')
  ghost.setAttribute('aria-hidden', 'true')
  ghost.inert = true
  ghost.style.cssText = `position:fixed;top:0;left:0;z-index:1;width:${document.documentElement.clientWidth}px;height:100vh;overflow:hidden;opacity:.001;pointer-events:none;contain:strict`
  const strip = document.createElement('div')
  // the copy keeps the page's own height above it: Chrome draws in tiles, and they must fall in the same places
  const top = document.getElementById(SECTIONS[0]).offsetTop
  strip.style.cssText = `position:relative;padding-top:${top}px`
  for (const id of SECTIONS) {
    const section = document.getElementById(id)
    if (section) strip.append(copyOf(section))
  }
  ghost.append(strip)
  document.body.append(ghost)
  try {
    const pictures = [...strip.querySelectorAll('.specimen img')].map(image => image.decode().catch(() => {}))
    await Promise.race([Promise.all(pictures), wait(900)])
    const show = async y => {
      strip.style.top = -y + 'px' // moved, not transformed: a transform would make Chrome layer the cards differently
      await settled()
    }
    const height = strip.offsetHeight
    const stage = strip.querySelector('.museum-stage')
    for (let y = top; y < height && idle(); y += window.innerHeight * .8) await show(y)
    // the front card arrives as a picture and comes alive later: two different drawings, so both are shown.
    // The live one is the slowest of all, so it waits for the opening words to be on screen.
    for (let i = 0; i < 30 && idle() && !document.querySelector('.garden-hero.is-grown'); i++) await wait(100)
    if (stage && idle()) {
      drawFront(strip)
      await show(stage.getBoundingClientRect().top - strip.getBoundingClientRect().top - 60)
    }
  } finally {
    ghost.remove()
  }
}
