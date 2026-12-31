import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import type { YearPoint } from '../model'
import { createGlassEngine, type GlassEngine, type GlassMode } from './engine'
import { createSpring, snapSpring, springSettled, stepSpring } from './spring'
import './LiquidGlassLineChart.css'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

export function LiquidGlassLineChart({
  points,
  labelledBy,
  format,
  annualLabel,
  cumulativeLabel,
  modeLabel,
  plotLabel,
}: {
  points: YearPoint[]
  labelledBy: string
  format: (value: number) => string
  annualLabel: string
  cumulativeLabel: string
  modeLabel: string
  plotLabel: string
}) {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pillRef = useRef<HTMLDivElement>(null)
  const pillYearRef = useRef<HTMLSpanElement>(null)
  const pillValueRef = useRef<HTMLSpanElement>(null)
  const liveRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<GlassEngine | null>(null)
  const dragRef = useRef<{
    id: number
    x: number
    y: number
    captured: boolean
    pointerType: string
  } | null>(null)
  const [mode, setMode] = useState<GlassMode>('annual')
  const groupId = useId()
  const plotHintId = useId()
  const firstYear = points[0]?.year ?? 0
  const lastYear = points[points.length - 1]?.year ?? 0
  const lastPoint = points[points.length - 1]
  const initialValue = lastPoint?.count ?? 0

  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    const pill = pillRef.current
    const pillYear = pillYearRef.current
    const pillValue = pillValueRef.current
    const live = liveRef.current
    if (!stage || !canvas || !pill || !pillYear || !pillValue || !live) return

    let engine: GlassEngine
    try {
      engine = createGlassEngine(canvas, stage, pill, pillYear, pillValue, live)
    } catch {
      return
    }
    engineRef.current = engine
    engine.setCopy({ format })
    engine.setPoints(points)
    engine.setMode(mode)
    engine.setReducedMotion(window.matchMedia(REDUCED_MOTION_QUERY).matches)

    const applySize = () => {
      const width = stage.clientWidth
      const height = stage.clientHeight
      const dpr = window.devicePixelRatio || 1
      engine.resize(width, height, dpr)
    }
    applySize()

    const resizeObserver = new ResizeObserver(() => applySize())
    resizeObserver.observe(stage)

    const intersection = new IntersectionObserver(
      (entries) => {
        engine.setInView(entries.some((entry) => entry.isIntersecting))
      },
      { threshold: 0.2 },
    )
    intersection.observe(stage)

    const motion = window.matchMedia(REDUCED_MOTION_QUERY)
    const onMotion = () => engine.setReducedMotion(motion.matches)
    motion.addEventListener('change', onMotion)

    const onDpr = () => applySize()
    const dprQuery = window.matchMedia(
      `(resolution: ${window.devicePixelRatio}dppx)`,
    )
    dprQuery.addEventListener('change', onDpr)

    return () => {
      resizeObserver.disconnect()
      intersection.disconnect()
      motion.removeEventListener('change', onMotion)
      dprQuery.removeEventListener('change', onDpr)
      engine.destroy()
      engineRef.current = null
    }
    // Engine owns subsequent prop updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    engineRef.current?.setPoints(points)
  }, [points])

  useEffect(() => {
    engineRef.current?.setMode(mode)
  }, [mode])

  useEffect(() => {
    engineRef.current?.setCopy({ format })
  }, [format])

  const localPoint = (event: PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current
    if (!stage) return null
    const rect = stage.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('.glass-chart__modes')) return
    const point = localPoint(event)
    if (!point) return
    dragRef.current = {
      id: event.pointerId,
      x: point.x,
      y: point.y,
      captured: event.pointerType !== 'touch',
      pointerType: event.pointerType,
    }
    if (event.pointerType !== 'touch') {
      event.currentTarget.setPointerCapture(event.pointerId)
      engineRef.current?.pointerAt(point.x, point.y)
    }
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('.glass-chart__modes')) return
    const point = localPoint(event)
    if (!point) return
    const drag = dragRef.current
    if (event.pointerType === 'touch') {
      if (!drag || drag.id !== event.pointerId) return
      const dx = point.x - drag.x
      const dy = point.y - drag.y
      if (!drag.captured) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
          dragRef.current = null
          return
        }
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
          drag.captured = true
          event.currentTarget.setPointerCapture(event.pointerId)
        } else {
          return
        }
      }
      event.preventDefault()
      engineRef.current?.pointerAt(point.x, point.y)
      return
    }
    engineRef.current?.pointerAt(point.x, point.y)
  }

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('.glass-chart__modes')) {
      dragRef.current = null
      return
    }
    const drag = dragRef.current
    if (drag?.pointerType === 'touch' && !drag.captured) {
      const point = localPoint(event)
      if (point) engineRef.current?.pointerAt(point.x, point.y)
    }
    dragRef.current = null
    engineRef.current?.pointerLeave()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const engine = engineRef.current
    if (!engine) return
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      engine.moveYear(-1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      engine.moveYear(1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      engine.jumpYear('home')
    } else if (event.key === 'End') {
      event.preventDefault()
      engine.jumpYear('end')
    }
  }

  return (
    <div className="glass-chart">
      <div
        ref={stageRef}
        className="glass-chart__stage"
        tabIndex={0}
        role="slider"
        aria-labelledby={labelledBy}
        aria-describedby={plotHintId}
        aria-valuemin={firstYear}
        aria-valuemax={lastYear}
        aria-valuenow={lastYear}
        aria-valuetext={`${lastYear}: ${format(Math.round(initialValue))}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => engineRef.current?.pointerLeave()}
        onFocus={() => engineRef.current?.focusLens()}
        onBlur={() => engineRef.current?.blurLens()}
        onKeyDown={onKeyDown}
      >
        <GlassToggle
          mode={mode}
          annualLabel={annualLabel}
          cumulativeLabel={cumulativeLabel}
          modeLabel={modeLabel}
          groupId={groupId}
          onSelect={setMode}
        />
        <span id={plotHintId} className="visually-hidden">
          {plotLabel}
        </span>
        <canvas ref={canvasRef} className="glass-chart__canvas" />
        <div ref={pillRef} className="glass-chart__pill" hidden>
          <span ref={pillYearRef} className="glass-chart__pill-year" />
          <span ref={pillValueRef} className="glass-chart__pill-value" />
        </div>
      </div>
      <div ref={liveRef} className="visually-hidden" aria-live="polite" />
    </div>
  )
}

function GlassToggle({
  mode,
  annualLabel,
  cumulativeLabel,
  modeLabel,
  groupId,
  onSelect,
}: {
  mode: GlassMode
  annualLabel: string
  cumulativeLabel: string
  modeLabel: string
  groupId: string
  onSelect: (mode: GlassMode) => void
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const annualRef = useRef<HTMLButtonElement>(null)
  const cumulativeRef = useRef<HTMLButtonElement>(null)
  const dropletRef = useRef<HTMLSpanElement>(null)
  const motionRef = useRef({
    x: createSpring(0),
    w: createSpring(72),
    stretch: createSpring(1),
    raf: 0,
    last: 0,
    reduced: false,
  })

  useEffect(() => {
    const motion = motionRef.current
    motion.reduced = window.matchMedia(REDUCED_MOTION_QUERY).matches
    const media = window.matchMedia(REDUCED_MOTION_QUERY)
    const onMotion = () => {
      motion.reduced = media.matches
    }
    media.addEventListener('change', onMotion)

    const paint = () => {
      const droplet = dropletRef.current
      if (!droplet) return
      droplet.style.width = `${motion.w.value.toFixed(1)}px`
      droplet.style.transform = `translateX(${motion.x.value.toFixed(1)}px) scaleX(${motion.stretch.value.toFixed(3)})`
    }

    const stop = () => {
      if (motion.raf) cancelAnimationFrame(motion.raf)
      motion.raf = 0
      motion.last = 0
    }

    const tick = (now: number) => {
      const dt =
        motion.last === 0 ? 1 / 60 : Math.min((now - motion.last) / 1000, 0.05)
      motion.last = now
      const prev = motion.x.value
      stepSpring(motion.x, dt, 16, 0.7)
      stepSpring(motion.w, dt, 16, 0.78)
      const speed = Math.min(1, Math.abs(motion.x.value - prev) / 8)
      motion.stretch.target = 1 + speed * 0.18
      stepSpring(motion.stretch, dt, 14, 0.68)
      if (springSettled(motion.x, 0.2) && springSettled(motion.w, 0.2)) {
        motion.stretch.target = 1
      }
      paint()
      if (
        springSettled(motion.x, 0.15) &&
        springSettled(motion.w, 0.15) &&
        springSettled(motion.stretch, 0.01)
      ) {
        snapSpring(motion.stretch, 1)
        paint()
        stop()
        return
      }
      motion.raf = requestAnimationFrame(tick)
    }

    const layout = (immediate: boolean) => {
      const track = trackRef.current
      const button =
        mode === 'annual' ? annualRef.current : cumulativeRef.current
      if (!track || !button) return
      const trackBox = track.getBoundingClientRect()
      const buttonBox = button.getBoundingClientRect()
      const x = buttonBox.left - trackBox.left
      const w = buttonBox.width
      if (immediate || motion.reduced) {
        snapSpring(motion.x, x)
        snapSpring(motion.w, w)
        snapSpring(motion.stretch, 1)
        paint()
        stop()
        return
      }
      motion.x.target = x
      motion.w.target = w
      if (!motion.raf) {
        motion.last = 0
        motion.raf = requestAnimationFrame(tick)
      }
    }

    layout(motion.x.value === 0 && motion.w.value === 72)
    const observer = new ResizeObserver(() => layout(true))
    if (trackRef.current) observer.observe(trackRef.current)

    return () => {
      stop()
      observer.disconnect()
      media.removeEventListener('change', onMotion)
    }
  }, [mode])

  return (
    <div
      ref={trackRef}
      className="glass-chart__modes"
      role="radiogroup"
      aria-labelledby={groupId}
    >
      <span className="visually-hidden" id={groupId}>
        {modeLabel}
      </span>
      <span
        ref={dropletRef}
        className="glass-chart__droplet"
        aria-hidden="true"
      />
      <button
        ref={annualRef}
        type="button"
        className={
          mode === 'annual'
            ? 'glass-chart__mode glass-chart__mode--active'
            : 'glass-chart__mode'
        }
        role="radio"
        aria-checked={mode === 'annual'}
        onClick={() => onSelect('annual')}
      >
        {annualLabel}
      </button>
      <button
        ref={cumulativeRef}
        type="button"
        className={
          mode === 'cumulative'
            ? 'glass-chart__mode glass-chart__mode--active'
            : 'glass-chart__mode'
        }
        role="radio"
        aria-checked={mode === 'cumulative'}
        onClick={() => onSelect('cumulative')}
      >
        {cumulativeLabel}
      </button>
    </div>
  )
}
