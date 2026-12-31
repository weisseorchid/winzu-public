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
        className="glass-chart__modes"
        role="radiogroup"
        aria-labelledby={groupId}
      >
        <span className="visually-hidden" id={groupId}>
          {modeLabel}
        </span>
        <ModeButton
          checked={mode === 'annual'}
          label={annualLabel}
          onSelect={() => setMode('annual')}
        />
        <ModeButton
          checked={mode === 'cumulative'}
          label={cumulativeLabel}
          onSelect={() => setMode('cumulative')}
        />
      </div>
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

function ModeButton({
  checked,
  label,
  onSelect,
}: {
  checked: boolean
  label: string
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      className={
        checked
          ? 'glass-chart__mode glass-chart__mode--active'
          : 'glass-chart__mode'
      }
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
    >
      {label}
    </button>
  )
}
