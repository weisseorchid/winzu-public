import { useEffect, useRef } from 'react'
import { useMessages } from '../../i18n/useMessages'
import { createGesturesEngine, type GesturesEngine } from './engine'
import './TwoGestures.css'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

export function TwoGestures() {
  const { t } = useMessages()
  const rootRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    if (!root || !canvas) return

    const ink = document.createElement('canvas')
    let engine: GesturesEngine | null = null
    try {
      engine = createGesturesEngine({ visible: canvas, ink })
    } catch {
      return
    }

    let raf = 0
    let running = false
    let inView = true
    let reduced = window.matchMedia(REDUCED_MOTION_QUERY).matches
    let last = 0
    let cssWidth = 0
    let cssHeight = 0
    let dpr = 1

    const cacheSize = (width: number, height: number) => {
      const nextWidth = Math.max(1, width)
      const nextHeight = Math.max(1, height)
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2)
      if (
        nextWidth === cssWidth &&
        nextHeight === cssHeight &&
        nextDpr === dpr
      ) {
        return
      }
      cssWidth = nextWidth
      cssHeight = nextHeight
      dpr = nextDpr
      engine?.resize(cssWidth, cssHeight, dpr)
      if (reduced) engine?.drawStatic()
    }

    const stop = () => {
      running = false
      if (raf) cancelAnimationFrame(raf)
      raf = 0
    }

    const tick = (now: number) => {
      if (!running || !engine) return
      const dt = last === 0 ? 1 / 60 : (now - last) / 1000
      last = now
      engine.frame(dt)
      raf = requestAnimationFrame(tick)
    }

    const start = () => {
      if (reduced || running || !inView) return
      if (document.visibilityState === 'hidden') return
      running = true
      last = 0
      raf = requestAnimationFrame(tick)
    }

    const syncPlayback = () => {
      if (reduced) {
        stop()
        engine?.drawStatic()
        return
      }
      if (document.visibilityState === 'hidden' || !inView) {
        stop()
        return
      }
      start()
    }

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const { width, height } = entry.contentRect
      cacheSize(width, height)
      syncPlayback()
    })
    resizeObserver.observe(root)

    const intersection = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting)
        syncPlayback()
      },
      { threshold: 0.01 },
    )
    intersection.observe(root)

    const motion = window.matchMedia(REDUCED_MOTION_QUERY)
    const onMotion = () => {
      reduced = motion.matches
      syncPlayback()
    }
    motion.addEventListener('change', onMotion)
    document.addEventListener('visibilitychange', syncPlayback)
    syncPlayback()

    return () => {
      stop()
      resizeObserver.disconnect()
      intersection.disconnect()
      motion.removeEventListener('change', onMotion)
      document.removeEventListener('visibilitychange', syncPlayback)
      engine?.destroy()
    }
  }, [])

  return (
    <section
      ref={rootRef}
      className="two-gestures"
      aria-label={t('home.gestures')}
    >
      <canvas
        ref={canvasRef}
        className="two-gestures__canvas"
        aria-hidden="true"
      />
    </section>
  )
}
