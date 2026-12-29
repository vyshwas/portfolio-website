import { useEffect, useRef, useState } from 'react'
import { growGently, W, H } from '../lib/specimens/index.js'

// A still portrait until this card is at the front; then the organism itself, which only
// runs while it can be seen. With reduced motion it is drawn once and moves when touched.
export default function Specimen({ slug, alt, live, calm }) {
  const canvas = useRef(null)
  const organism = useRef(null)
  const redraw = useRef(() => {})
  const [action, setAction] = useState('')

  useEffect(() => {
    if (!live) return
    const el = canvas.current
    const g = el.getContext('2d')
    let frame = 0, started = 0, visible = false, last = 0
    let abandon = () => {}

    const draw = () => {
      const box = el.getBoundingClientRect()
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
      const width = Math.round(el.clientWidth * ratio), height = Math.round(el.clientHeight * ratio)
      if (!box.width || !organism.current) return
      if (el.width !== width || el.height !== height) { el.width = width; el.height = height }
      const scale = Math.max(width / W, height / H)
      g.setTransform(scale, 0, 0, scale, (width - W * scale) / 2, (height - H * scale) / 2)
      organism.current.draw(g)
      el.dataset.live = 'true'
    }
    redraw.current = () => {
      if (calm) { for (let i = 0; i < 40; i++) organism.current?.step(); draw() }
      setAction(organism.current?.actionLabel() ?? '')
    }
    const tick = now => {
      frame = requestAnimationFrame(tick)
      if (now - last < 1000 / 40) return
      last = now
      organism.current.step()
      draw()
      setAction(organism.current.actionLabel())
    }
    const sync = () => {
      cancelAnimationFrame(frame)
      if (!organism.current) return
      if (visible && !document.hidden && !calm) frame = requestAnimationFrame(tick)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      // grown only once it is first seen, a beat after the card has settled
      if (visible && !organism.current && !started) started = setTimeout(() => {
        abandon = growGently(slug, grown => {
          organism.current = grown
          // already scrolled past: the first drawing holds the page up, so it waits until the card is seen again
          if (visible || calm) draw()
          setAction(grown.actionLabel())
          sync()
        })
      }, 350)
      sync()
    }, { threshold: .2 })
    observer.observe(el)
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearTimeout(started)
      abandon()
      cancelAnimationFrame(frame)
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
      organism.current = null
      delete el.dataset.live
    }
  }, [slug, live, calm])

  // pointer position in the organism's own coordinates
  const place = event => {
    const el = canvas.current, box = el.getBoundingClientRect()
    const scale = Math.max(el.clientWidth / W, el.clientHeight / H)
    return [
      ((event.clientX - box.left) / box.width * el.clientWidth - (el.clientWidth - W * scale) / 2) / scale,
      ((event.clientY - box.top) / box.height * el.clientHeight - (el.clientHeight - H * scale) / 2) / scale,
    ]
  }

  return (
    <div className="specimen">
      <img src={`./assets/specimens/${slug}.webp`} alt={alt} loading="lazy" decoding="async" draggable="false" />
      {live && (
        <>
          <canvas
            ref={canvas}
            aria-hidden="true"
            onPointerDown={event => {
              event.stopPropagation()
              organism.current?.press?.(...place(event))
              redraw.current()
            }}
            onPointerUp={event => event.stopPropagation()}
            onPointerMove={event => {
              if (!organism.current?.move) return
              organism.current.move(...place(event), event.buttons > 0)
              if (calm) redraw.current()
            }}
          />
          {action && (
            <button
              type="button"
              className="specimen-act"
              onPointerDown={event => event.stopPropagation()}
              onClick={() => { organism.current?.act(); redraw.current() }}
            >
              {action}
            </button>
          )}
        </>
      )}
    </div>
  )
}
