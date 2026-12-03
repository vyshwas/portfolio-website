import { useEffect, useRef } from 'react'
import { createPrismBloom } from '../lib/prism-bloom.js'

export default function Painting({ calm }) {
  const canvas = useRef(null)

  // The still image paints first and stays as the fallback; calm mode draws one frame.
  useEffect(() => {
    // with reduced motion the still picture is the whole thing
    if (calm) return
    let dispose
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      near.disconnect()
      dispose = createPrismBloom(canvas.current)
    }, { rootMargin: '900px 0px' })
    near.observe(canvas.current)
    return () => {
      near.disconnect()
      dispose?.()
    }
  }, [calm])

  return (
    <div className="paint-scene">
      <picture>
        <source media="(max-width: 767px)" srcSet="./assets/painting/bloom-tall.webp" />
        <img className="paint-still" src="./assets/painting/bloom-wide.webp" alt="" loading="lazy" decoding="async" />
      </picture>
      <canvas ref={canvas} className="paint-canvas" aria-hidden="true" />
    </div>
  )
}
