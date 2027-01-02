import { useEffect, useRef } from 'react'
import { createApocalypseEngine, type ApocalypseEngine } from './engine'
import './ApocalypseField.css'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

export function ApocalypseField({
  label,
  stillLabel,
}: {
  label: string
  stillLabel: string
}) {
  const rootRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    if (!root || !canvas) return

    let engine: ApocalypseEngine | null = null
    try {
      engine = createApocalypseEngine(canvas)
    } catch {
      return
    }

    if (import.meta.env.DEV) {
      const pace = Number(
        new URLSearchParams(window.location.search).get('pace'),
      )
      if (Number.isFinite(pace) && pace > 0) engine.setPace(pace)
    }

    let raf = 0
    let running = false
    let inView = true
    let reduced = window.matchMedia(REDUCED_MOTION_QUERY).matches
    let last = 0
    let cssWidth = 0
    let cssHeight = 0
    let dpr = 1
    engine.setReduced(reduced)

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

    const localPoint = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      }
    }

    const tick = (now: number) => {
      if (!running || !engine) return
      const dt = last === 0 ? 1 / 60 : (now - last) / 1000
      last = now
      engine.frame(dt)
      raf = requestAnimationFrame(tick)
    }

    const start = () => {
      if (running || !inView) return
      if (document.visibilityState === 'hidden') return
      running = true
      last = 0
      raf = requestAnimationFrame(tick)
    }

    const syncPlayback = () => {
      if (document.visibilityState === 'hidden' || !inView) {
        stop()
        return
      }
      if (reduced) engine?.drawStatic()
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
      engine?.setReduced(reduced)
      syncPlayback()
    }
    motion.addEventListener('change', onMotion)
    document.addEventListener('visibilitychange', syncPlayback)

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return
      const point = localPoint(event)
      engine?.plant(point.x, point.y)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      engine?.plant(cssWidth * 0.5, cssHeight * 0.5)
    }

    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('keydown', onKeyDown)
    syncPlayback()

    return () => {
      stop()
      resizeObserver.disconnect()
      intersection.disconnect()
      motion.removeEventListener('change', onMotion)
      document.removeEventListener('visibilitychange', syncPlayback)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('keydown', onKeyDown)
      engine?.destroy()
    }
  }, [])

  return (
    <figure ref={rootRef} className="apocalypse-field">
      <canvas
        ref={canvasRef}
        className="apocalypse-field__canvas"
        role="img"
        tabIndex={0}
        aria-label={label}
      />
      <figcaption className="visually-hidden">{stillLabel}</figcaption>
    </figure>
  )
}
