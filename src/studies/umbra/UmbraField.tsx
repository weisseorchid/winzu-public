import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { createUmbraEngine, type UmbraEngine } from './engine'
import { createUmbraSound, type UmbraSound } from './sound'
import './UmbraField.css'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

export type UmbraFieldHandle = {
  setSoundEnabled: (enabled: boolean) => void
}

export const UmbraField = forwardRef<
  UmbraFieldHandle,
  {
    label: string
    stillLabel: string
  }
>(function UmbraField({ label, stillLabel }, ref) {
  const rootRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const soundRef = useRef<UmbraSound | null>(null)

  useImperativeHandle(ref, () => ({
    setSoundEnabled(enabled) {
      const sound = soundRef.current
      if (!sound) return
      if (enabled) {
        void sound.enable()
        return
      }
      sound.disable()
    },
  }))

  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    if (!root || !canvas) return

    let engine: UmbraEngine | null = null
    try {
      engine = createUmbraEngine(canvas)
    } catch {
      return
    }

    const sound = createUmbraSound()
    soundRef.current = sound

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

    const snapToPixelGrid = () => {
      canvas.style.transform = 'none'
      const rect = canvas.getBoundingClientRect()
      const dx = Math.round(rect.left) - rect.left
      const dy = Math.round(rect.top) - rect.top
      canvas.style.transform = `translate(${dx}px, ${dy}px)`
    }

    const cacheSize = (width: number, height: number) => {
      const nextWidth = Math.max(1, Math.floor(width))
      const nextHeight = Math.max(1, Math.floor(height))
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2)
      if (
        nextWidth !== cssWidth ||
        nextHeight !== cssHeight ||
        nextDpr !== dpr
      ) {
        cssWidth = nextWidth
        cssHeight = nextHeight
        dpr = nextDpr
        engine?.resize(cssWidth, cssHeight, dpr)
        if (reduced) engine?.drawStatic()
      }
      snapToPixelGrid()
    }

    const stop = () => {
      running = false
      if (raf) cancelAnimationFrame(raf)
      raf = 0
    }

    const applyNight = (night: number) => {
      const rootEl = document.documentElement
      const current = rootEl.dataset.umbraInk
      let ink = current === 'light' || current === 'dark' ? current : 'site'
      if (ink === 'light') {
        if (night < 0.5) ink = night >= 0.28 ? 'dark' : 'site'
      } else if (night >= 0.56) {
        ink = 'light'
      } else if (night >= 0.28) {
        ink = 'dark'
      } else {
        ink = 'site'
      }
      rootEl.dataset.umbra = ''
      rootEl.dataset.umbraInk = ink
      rootEl.style.setProperty('--umbra-night', night.toFixed(3))
    }

    const tick = (now: number) => {
      if (!running || !engine) return
      const dt = last === 0 ? 1 / 60 : (now - last) / 1000
      last = now
      engine.frame(dt)
      sound.setCoverage(engine.coverage())
      applyNight(engine.night())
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
      const hidden = document.visibilityState === 'hidden' || !inView
      sound.setHidden(hidden)
      if (reduced) {
        stop()
        engine?.drawStatic()
        if (engine) {
          sound.setCoverage(engine.coverage())
          applyNight(engine.night())
        }
        return
      }
      if (hidden) {
        stop()
        return
      }
      start()
    }

    const resizeObserver = new ResizeObserver(() => {
      const rect = root.getBoundingClientRect()
      cacheSize(rect.width, rect.height)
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
      sound.destroy()
      soundRef.current = null
      engine?.destroy()
      document.documentElement.style.removeProperty('--umbra-night')
      delete document.documentElement.dataset.umbra
      delete document.documentElement.dataset.umbraInk
    }
  }, [])

  return (
    <figure ref={rootRef} className="umbra-field">
      <canvas
        ref={canvasRef}
        className="umbra-field__canvas"
        role="img"
        aria-label={label}
      />
      <figcaption className="visually-hidden">{stillLabel}</figcaption>
    </figure>
  )
})
