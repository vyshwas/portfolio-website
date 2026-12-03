import { useRef, useState } from 'react'
import { useReducedMotion } from '../lib/motion.js'
import { projects } from '../data/projects.js'
import { ProjectWorkspace } from './Projects.jsx'
import Icon from './Icon.jsx'
import Painting from './Painting.jsx'
import Specimen from './Specimen.jsx'
import { nature } from '../data/nature.js'
import './painting.css'
import './selected-work.css'
import './museum.css'

// `image` is the product shot used when it differs from the case-study preview
const presentation = {
  Awara: { category: 'Research & product systems' },
  Nocturne: { category: 'Trust & interaction design' },
  Munim: { category: 'Agentic finance & product systems' },
  Tuck: { category: 'Behaviour design & mobile' },
  Furnace: { category: 'Trust & developer tooling' },
  'The Whole Fruit': { category: 'Brand strategy & packaging', image: './assets/painting/whole-fruit.webp' },
  Gamut: { category: 'Design tooling & engineering' },
}

const total = projects.length
const pad = number => String(number).padStart(2, '0')
// shortest way round from the current card, so the fan wraps in both directions
const offsetOf = (index, current) => ((index - current + total + Math.floor(total / 2)) % total) - Math.floor(total / 2)
const screensOf = project => presentation[project.title].image || project.preview

export default function SelectedWork() {
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState(null)
  const [mode, setMode] = useState('study')
  const [screens, setScreens] = useState(false)
  const swipe = useRef(null)
  const calm = useReducedMotion()
  const go = index => {
    setScreens(false)
    setCurrent((index + total) % total)
  }

  const open = (project, nextMode) => {
    setSelected(project)
    setMode(nextMode)
  }
  const keys = event => {
    if (event.key === 'ArrowLeft') go(current - 1)
    else if (event.key === 'ArrowRight') go(current + 1)
    else return
    event.preventDefault()
  }
  const release = event => {
    const from = swipe.current
    swipe.current = null
    if (from !== null && Math.abs(event.clientX - from) > 50) go(current + (event.clientX < from ? 1 : -1))
  }

  return (
    <section id="experiments" tabIndex={-1} className={'selected-work museum' + (calm ? ' is-calm' : '')} aria-labelledby="work-heading">
      <div className="museum-bloom" data-bloom aria-hidden="true">
        <Painting calm={calm} />
      </div>

      <header className="gallery-heading">
        <h2 id="work-heading">Selected <em>work.</em></h2>
        <p>Seven projects, each beside the living system it reminds me of. Touch one.</p>
      </header>

      <div
        id="work-gallery"
        className="museum-stage"
        role="group"
        aria-roledescription="carousel"
        aria-label="Projects"
        onKeyDown={keys}
        onPointerDown={event => { swipe.current = event.clientX }}
        onPointerUp={release}
        onPointerCancel={() => { swipe.current = null }}
      >
        {projects.map((project, index) => {
          const detail = presentation[project.title]
          const wild = nature[project.title]
          const offset = offsetOf(index, current)
          const front = offset === 0
          const showScreens = front && screens
          return (
            <article
              key={project.no}
              className="museum-card"
              data-project={wild.slug}
              data-offset={Math.max(-3, Math.min(3, offset))}
              aria-labelledby={'work-title-' + wild.slug}
              aria-hidden={!front}
              onClick={front ? undefined : () => go(index)}
            >
              <div className="museum-inner" inert={!front}>
                <div className="museum-art">
                  {showScreens
                    ? <img className="museum-screens" src={screensOf(project)} alt={project.previewAlt} decoding="async" draggable="false" />
                    : <Specimen slug={wild.slug} alt={wild.alt} live={front} calm={calm} />}
                  <button className="museum-flip" type="button" aria-pressed={showScreens} onClick={() => setScreens(!screens)}>
                    {showScreens ? 'Show specimen' : 'Show product'}
                  </button>
                </div>
                <div className="museum-label">
                  <div className="museum-title">
                    <h3 id={'work-title-' + wild.slug}>{project.title}</h3>
                    <span>{project.year}</span>
                  </div>
                  <p className="museum-line">{project.tagline}</p>
                  <p className="museum-facts">{detail.category}<br />Specimen: {wild.from.toLowerCase()}</p>
                  <div className="museum-actions">
                    <button className="museum-study" type="button" onClick={() => open(project, 'study')} aria-label={'Read the ' + project.title + ' case study'}>
                      Case study <Icon name="arrow" />
                    </button>
                    {project.protoUrl ? (
                      <button className="museum-demo" type="button" onClick={() => open(project, 'prototype')} aria-label={'Try the ' + project.title + ' prototype'}>
                        Try prototype <Icon name="external" />
                      </button>
                    ) : project.link && (
                      <a className="museum-demo" href={project.link} target="_blank" rel="noopener noreferrer">
                        Visit <Icon name="external" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      <div className="museum-controls" onKeyDown={keys}>
        <button className="museum-step is-back" type="button" onClick={() => go(current - 1)} aria-label="Previous project"><Icon name="arrow" /></button>
        <p className="museum-now" aria-live="polite">
          <strong>{projects[current].title}</strong>
          <span>{pad(current + 1)} of {pad(total)}</span>
        </p>
        <button className="museum-step" type="button" onClick={() => go(current + 1)} aria-label="Next project"><Icon name="arrow" /></button>
      </div>
      <div className="museum-dots" onKeyDown={keys}>
        {projects.map((project, index) => (
          <button key={project.no} type="button" onClick={() => go(index)} aria-label={'Show ' + project.title} aria-current={index === current || undefined} />
        ))}
      </div>

      {selected && (
        <ProjectWorkspace
          key={selected.no}
          project={selected}
          mode={mode}
          onMode={setMode}
          onClose={() => setSelected(null)}
          onNext={() => {
            const next = (projects.indexOf(selected) + 1) % total
            go(next)
            open(projects[next], 'study')
          }}
        />
      )}
    </section>
  )
}
