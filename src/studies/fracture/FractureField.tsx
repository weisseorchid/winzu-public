import { useEffect, useRef } from 'react'
import {
  createFractureEngine,
  IDLE_FIRST,
  IDLE_GAP,
  type FractureEngine,
} from './engine'
import './FractureField.css'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

export function FractureField({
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

    let engine: FractureEngine | null = null
    try {
      engine = createFractureEngine(canvas)
    } catch {
      return
    }

    let raf = 0
    let idleTimer = 0
    let running = false
    let inView = true
    let reduced = window.matchMedia(REDUCED_MOTION_QUERY).matches
    let last = 0
    let cssWidth = 0
    let cssHeight = 0
    let dpr = 1
    let pointerId: number | null = null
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

    const clearIdle = () => {
      if (idleTimer) window.clearTimeout(idleTimer)
      idleTimer = 0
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
      if (!engine.busy()) {
        stop()
        armIdle(IDLE_GAP)
        return
      }
      raf = requestAnimationFrame(tick)
    }

    const start = () => {
      if (reduced || running || !inView) return
      if (document.visibilityState === 'hidden') return
      running = true
      last = 0
      raf = requestAnimationFrame(tick)
    }

    const armIdle = (seconds: number) => {
      clearIdle()
      if (!inView || document.visibilityState === 'hidden') return
      idleTimer = window.setTimeout(() => {
        idleTimer = 0
        if (!engine || !inView) return
        const pad = 0.22
        engine.strike(
          cssWidth * (pad + Math.random() * (1 - pad * 2)),
          cssHeight * (pad + Math.random() * (1 - pad * 2)),
          0.52 + Math.random() * 0.2,
        )
        if (reduced) engine.drawStatic()
        else start()
      }, seconds * 1000)
    }

    const syncPlayback = () => {
      if (reduced) {
        stop()
        engine?.drawStatic()
        return
      }
      if (document.visibilityState === 'hidden' || !inView) {
        stop()
        clearIdle()
        return
      }
      if (engine?.busy()) start()
      else if (!idleTimer) armIdle(IDLE_FIRST)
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
      pointerId = event.pointerId
      canvas.setPointerCapture(event.pointerId)
      clearIdle()
      engine?.press(point.x, point.y)
      if (reduced) engine?.frame(0)
      else start()
    }

    const onPointerMove = (event: PointerEvent) => {
      if (pointerId !== event.pointerId) return
      const point = localPoint(event)
      engine?.move(point.x, point.y)
    }

    const onPointerUp = (event: PointerEvent) => {
      if (pointerId !== event.pointerId) return
      pointerId = null
      engine?.release()
      if (reduced) engine?.drawStatic()
      else start()
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      clearIdle()
      engine?.strike(cssWidth * 0.5, cssHeight * 0.5, 0.78)
      if (reduced) engine?.drawStatic()
      else start()
    }

    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerUp)
    canvas.addEventListener('keydown', onKeyDown)
    syncPlayback()

    return () => {
      stop()
      clearIdle()
      resizeObserver.disconnect()
      intersection.disconnect()
      motion.removeEventListener('change', onMotion)
      document.removeEventListener('visibilitychange', syncPlayback)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
      canvas.removeEventListener('keydown', onKeyDown)
      engine?.destroy()
    }
  }, [])

  return (
    <figure ref={rootRef} className="fracture-field">
      <canvas
        ref={canvasRef}
        className="fracture-field__canvas"
        role="img"
        tabIndex={0}
        aria-label={label}
      />
      <figcaption className="visually-hidden">{stillLabel}</figcaption>
    </figure>
  )
}
