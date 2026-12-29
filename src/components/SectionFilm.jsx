import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../lib/motion.js'
import './contact-film.css'

// Plays muted once it is on screen, stops when it leaves. With reduced motion it waits for a click.
export default function SectionFilm({ src, poster, label, transcript }) {
  const video = useRef(null)
  const stopped = useRef(false) // the visitor pressed pause: scrolling must not restart it
  const calm = useReducedMotion()
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [ended, setEnded] = useState(false)

  useEffect(() => {
    const el = video.current
    let timer = 0
    // Starting a film holds the page up for a moment, so it waits until the scrolling has settled.
    const settle = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        window.removeEventListener('scroll', settle)
        if (!stopped.current && !el.ended) el.play().catch(() => {})
      }, 160)
    }
    const cancel = () => {
      clearTimeout(timer)
      window.removeEventListener('scroll', settle)
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        cancel()
        if (!entry.isIntersecting) el.pause()
        else if (!calm && !stopped.current && !el.ended) {
          window.addEventListener('scroll', settle, { passive: true })
          settle()
        }
      },
      { threshold: 0.5 },
    )
    observer.observe(el)
    return () => {
      cancel()
      observer.disconnect()
    }
  }, [calm])

  const toggle = () => {
    const el = video.current
    stopped.current = !el.paused
    if (el.paused) el.play().catch(() => {})
    else el.pause()
  }

  const toggleSound = () => {
    const el = video.current
    const next = !el.muted
    el.muted = next
    // turning sound on starts the film again, so the sound lines up from the first frame
    if (!next) {
      el.currentTime = 0
      stopped.current = false
      el.play().catch(() => {})
    }
  }

  return (
    <figure className="contact-film">
      <video
        ref={video}
        src={src}
        poster={poster}
        preload="none"
        muted
        playsInline
        width="1920"
        height="1080"
        aria-label={label}
        onPlay={() => {
          setPlaying(true)
          setEnded(false)
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false)
          setEnded(true)
        }}
        onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
        onClick={toggle}
      />
      <figcaption>
        <button type="button" onClick={toggle}>
          {playing ? 'Pause' : ended ? 'Replay' : 'Play'}
        </button>
        <button type="button" onClick={toggleSound} aria-pressed={!muted}>
          {muted ? 'Sound on' : 'Sound off'}
        </button>
        <details>
          <summary>Read the film as text</summary>
          <p>{transcript}</p>
        </details>
      </figcaption>
    </figure>
  )
}
