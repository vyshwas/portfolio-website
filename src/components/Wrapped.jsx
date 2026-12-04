import { useRef, useState } from 'react'
import stats from '../data/wrapped.json'
import Icon from './Icon.jsx'
import './wrapped.css'

// Claude Wrapped: a Spotify-Wrapped-style story about how I worked with AI this
// year. The story itself lives at public/wrapped/ (copied there by
// ClaudeWrapped/export-portfolio.js) and only loads when someone presses play.
const fmt = (n) => n.toLocaleString('en-US')

export default function Wrapped() {
  const [playing, setPlaying] = useState(false)
  const frame = useRef(null)

  return (
    <section id="wrapped" className="wrapped night" aria-labelledby="wrapped-heading" tabIndex={-1}>
      <div className="wr-container">
        <div className="wr-copy">
          <p className="wr-kicker">Side project · {stats.year}</p>
          <h2 id="wrapped-heading">My year with Claude, <em>wrapped.</em></h2>
          <p className="wr-lede">
            I read my own chat history from {stats.apps} AI tools, counted every
            prompt I sent, and designed the result the way Spotify does Wrapped:
            one stat per screen, bold colour, tap through.
          </p>
          <dl className="wr-stats">
            <div><dt>prompts</dt><dd>{fmt(stats.prompts)}</dd></div>
            <div><dt>days showed up</dt><dd>{stats.activeDays}<small>/{stats.spanDays}</small></dd></div>
            <div><dt>day streak</dt><dd>{stats.streak}</dd></div>
            <div><dt>after 10 PM</dt><dd>{stats.nightPct}<small>%</small></dd></div>
          </dl>
          <div className="wr-actions">
            {!playing && (
              <button type="button" className="wr-play" onClick={() => setPlaying(true)}>
                Play the story
              </button>
            )}
            <a className="wr-open" href="./wrapped/index.html" target="_blank" rel="noopener">
              Open full screen <Icon name="external" />
            </a>
          </div>
        </div>

        <div className={'wr-phone' + (playing ? ' is-playing' : '')}>
          {playing ? (
            <iframe
              ref={frame}
              src="./wrapped/index.html"
              title="Claude Wrapped 2026, a tap-through story"
              onLoad={() => frame.current?.focus()}
            />
          ) : (
            <button type="button" className="wr-poster" onClick={() => setPlaying(true)} aria-label="Play Claude Wrapped">
              <img src="./assets/wrapped-poster.webp" alt="" width="540" height="960" loading="lazy" decoding="async" />
              <span className="wr-poster-play" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
