import { Fragment, useEffect, useRef, useState } from 'react'
import { useReducedMotion, scrollToTarget } from '../lib/motion.js'
import { createGarden } from '../lib/garden.js'
import Icon from './Icon.jsx'
import './garden.css'

// Positioning statement. A trailing * marks the word set in italic.
const STATEMENT = 'I make high-stakes moments feel calm.*'.split(' ')

export default function GardenHero() {
  const canvas = useRef(null)
  const garden = useRef(null)
  const calm = useReducedMotion()
  // the words wait for the garden to grow; they never wait longer than a few seconds
  const [grown, setGrown] = useState(false)

  useEffect(() => {
    garden.current = createGarden(canvas.current, { still: calm, onReady: () => setGrown(true) })
    const fallback = setTimeout(() => setGrown(true), garden.current ? 3600 : 100)
    return () => {
      clearTimeout(fallback)
      garden.current?.destroy()
    }
  }, [calm])

  const scatter = on => garden.current?.scatter(on)

  return (
    <section
      id="hero"
      className={'garden-hero' + (grown || calm ? ' is-grown' : '') + (calm ? ' is-calm' : '')}
      aria-labelledby="garden-title"
    >
      <div className="garden-scene" aria-hidden="true">
        <img src="./assets/garden/still.webp" alt="" />
        <canvas ref={canvas} />
      </div>
      <svg className="garden-seed" viewBox="0 0 48 48" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => <path key={i} d="M24 24C18 16 19 7 24 4c5 3 6 12 0 20Z" transform={`rotate(${i * 60} 24 24)`} />)}
      </svg>
      <div className="garden-copy">
        <p className="garden-role">Vishwas Mehta · Product designer, Bengaluru</p>
        <h1 id="garden-title" className="garden-title">
          {STATEMENT.map((word, index) => (
            <Fragment key={index}>
              <span className={word.endsWith('*') ? 'is-key' : undefined} style={{ '--i': index }}>{word.replace('*', '')}</span>
              {index < STATEMENT.length - 1 ? ' ' : ''}
            </Fragment>
          ))}
        </h1>
        <p className="garden-line">Systems thinking before visual polish. Design that ships. Code that feels.</p>
      </div>
      <div className="garden-actions">
        <button
          type="button"
          className="garden-primary"
          onPointerEnter={() => scatter(true)}
          onPointerLeave={() => scatter(false)}
          onClick={() => { scatter(false); scrollToTarget('#experiments') }}
        >
          Explore the work <Icon name="arrow" />
        </button>
        <a className="garden-secondary" href="./resume.pdf" target="_blank" rel="noopener noreferrer">
          Résumé <Icon name="external" />
        </a>
      </div>
    </section>
  )
}
