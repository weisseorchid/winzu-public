import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useMessages } from '../../i18n/useMessages'
import './LighthouseAnimation.css'

const FRAME_COUNT = 5
const FRAME_WIDTH = 960
const FRAME_HEIGHT = 640
const FRAMES = Array.from(
  { length: FRAME_COUNT },
  (_, index) => `/animations/sprite_${index + 1}.avif`,
)
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

interface LighthouseAnimationProps {
  duration?: number
  paused?: boolean
}

function preloadFrame(src: string) {
  return new Promise<void>((resolve) => {
    const image = new Image()
    image.decoding = 'async'
    image.fetchPriority = 'low'
    image.onload = () => resolve()
    image.onerror = () => resolve()
    image.src = src
  })
}

export function LighthouseAnimation({
  duration = 12,
  paused = false,
}: LighthouseAnimationProps) {
  const { t } = useMessages()
  const heroRef = useRef<HTMLImageElement>(null)
  const [active, setActive] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [sequenceReady, setSequenceReady] = useState(false)
  const [pausedByUser, setPausedByUser] = useState(false)
  const [finished, setFinished] = useState(false)
  const [showControl, setShowControl] = useState(false)
  const stepRef = useRef({ index: 0, direction: 1 })
  const isPaused = paused || pausedByUser

  // Ping-pong: 1→…→end→…→1 (endpoints once each per turn)
  const stepCount = (FRAME_COUNT - 1) * 2
  const fadeSeconds = Math.min(0.7, duration / stepCount / 4)
  const showSequence = !reducedMotion && sequenceReady && !finished
  const displayed = showSequence ? active : 0

  useEffect(() => {
    const media = window.matchMedia(REDUCED_MOTION_QUERY)
    const onChange = () => {
      const matches = media.matches
      if (matches) {
        setActive(0)
        stepRef.current = { index: 0, direction: 1 }
      }
      setReducedMotion(matches)
      setShowControl(!matches)
    }
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (reducedMotion || isPaused) return

    const image = heroRef.current
    if (!image) return

    let cancelled = false
    let started = false
    const start = () => {
      if (started) return
      started = true
      void Promise.all(FRAMES.slice(1).map(preloadFrame)).then(() => {
        if (!cancelled) setSequenceReady(true)
      })
    }

    image.addEventListener('load', start)
    if (image.complete && image.naturalWidth > 0) start()

    return () => {
      cancelled = true
      image.removeEventListener('load', start)
    }
  }, [isPaused, reducedMotion])

  useEffect(() => {
    if (isPaused || reducedMotion || !sequenceReady || finished) return

    const slotMs = (duration * 1000) / stepCount
    let cancelled = false

    const slotTimer = window.setInterval(() => {
      if (cancelled) return
      const step = stepRef.current
      if (step.index === 0 && step.direction === -1) {
        setActive(0)
        setFinished(true)
        return
      }
      if (step.index === FRAME_COUNT - 1) step.direction = -1
      else if (step.index === 0) step.direction = 1
      step.index += step.direction
      setActive(step.index)
      if (step.index === 0 && step.direction === -1) setFinished(true)
    }, slotMs)

    return () => {
      cancelled = true
      window.clearInterval(slotTimer)
    }
  }, [duration, finished, isPaused, reducedMotion, sequenceReady, stepCount])

  const frames = showSequence ? FRAMES : FRAMES.slice(0, 1)

  return (
    <div className="lighthouse-player">
      <div
        className={`lighthouse-animation${isPaused ? ' paused' : ''}`}
        style={{ '--fade': `${fadeSeconds}s` } as CSSProperties}
        role="img"
        aria-label={t('lighthouse.label')}
      >
        {frames.map((src, index) => (
          <img
            key={src}
            ref={index === 0 ? heroRef : undefined}
            className={`lighthouse-animation__frame${
              index === displayed ? ' is-active' : ''
            }`}
            src={src}
            alt=""
            width={FRAME_WIDTH}
            height={FRAME_HEIGHT}
            draggable={false}
            decoding={index === 0 ? 'auto' : 'async'}
            fetchPriority={index === 0 ? 'high' : 'low'}
          />
        ))}
      </div>
      {showControl ? (
        <button
          type="button"
          className="lighthouse-player__pause"
          aria-pressed={isPaused}
          onClick={() => {
            if (finished) {
              stepRef.current = { index: 0, direction: 1 }
              setActive(0)
              setPausedByUser(false)
              setFinished(false)
              return
            }
            setPausedByUser((value) => !value)
          }}
        >
          {t('lighthouse.pause')}
        </button>
      ) : null}
    </div>
  )
}
