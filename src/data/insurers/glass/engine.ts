import type { YearPoint } from '../model'
import {
  monotoneTangents,
  niceMax,
  sampleMonotone,
  type CurvePoint,
} from './curve'
import { createSpring, snapSpring, springSettled, stepSpring } from './spring'

export type GlassMode = 'annual' | 'cumulative'

export type GlassEngineCopy = {
  format: (value: number) => string
}

type Layout = {
  cssW: number
  cssH: number
  dpr: number
  padL: number
  padR: number
  padT: number
  padB: number
  plotW: number
  plotH: number
  compact: boolean
}

type Palette = {
  paper: string
  ink: string
  text: string
  secondary: string
  muted: string
  border: string
  accent: string
  surface: string
}

const DRAW_MS = 920
const LENS_DESKTOP = 80
const LENS_MOBILE = 64
const MAGNIFY = 1.95

export type GlassEngine = {
  setPoints: (points: YearPoint[]) => void
  setMode: (mode: GlassMode) => void
  setCopy: (copy: GlassEngineCopy) => void
  setReducedMotion: (reduced: boolean) => void
  setInView: (inView: boolean) => void
  resize: (cssW: number, cssH: number, dpr: number) => void
  pointerAt: (cssX: number, cssY: number) => void
  pointerLeave: () => void
  focusLens: () => void
  blurLens: () => void
  moveYear: (delta: number) => void
  jumpYear: (edge: 'home' | 'end') => void
  destroy: () => void
}

export function createGlassEngine(
  canvas: HTMLCanvasElement,
  stage: HTMLElement,
  pill: HTMLElement,
  pillYear: HTMLElement,
  pillValue: HTMLElement,
  live: HTMLElement,
): GlassEngine {
  const visible = canvas.getContext('2d', { alpha: false })
  if (!visible) {
    throw new Error('Canvas 2D is unavailable')
  }

  const offscreen = document.createElement('canvas')
  const offCtx = offscreen.getContext('2d', {
    alpha: false,
    willReadFrequently: true,
  })
  if (!offCtx) {
    throw new Error('Offscreen canvas 2D is unavailable')
  }

  const lensCanvas = document.createElement('canvas')
  const lensCtx = lensCanvas.getContext('2d', { willReadFrequently: true })
  if (!lensCtx) {
    throw new Error('Lens canvas 2D is unavailable')
  }
  let lensImage: ImageData | null = null
  let chartPixels: ImageData | null = null

  let points: YearPoint[] = []
  let format = (value: number) => String(value)
  let reduced = false
  let inView = true
  let destroyed = false
  let layout: Layout = makeLayout(1, 1, 1)
  let palette = readPalette(canvas)

  let drawProgress = 0
  let drawStarted = 0
  let drawnIn = false
  let chartDirty = true
  let lensVisible = false
  let lensHeld = false
  let yearIndex = 0
  let lastAnnounced = -1
  let lastAnnouncedValue = Number.NaN
  let lastFrame = 0
  let raf = 0
  let running = false

  const lensX = createSpring(0)
  const lensY = createSpring(0)
  const stretch = createSpring(1)
  const squash = createSpring(1)
  const angle = createSpring(0)
  const blend = createSpring(0)
  const yMaxSpring = createSpring(1)

  let lastPointerX = 0
  let lastPointerT = 0
  let velocityX = 0

  const valuesFor = (blendValue: number): number[] => {
    const t = blendValue
    return points.map(
      (point) => point.count + (point.cumulative - point.count) * t,
    )
  }

  const maxForBlend = (blendValue: number): number => {
    const annual = niceMax(Math.max(...points.map((point) => point.count), 1))
    const cumulative = niceMax(
      Math.max(...points.map((point) => point.cumulative), 1),
    )
    return annual + (cumulative - annual) * blendValue
  }

  const yearX = (index: number): number => {
    if (points.length <= 1) return layout.padL + layout.plotW / 2
    return layout.padL + (index / (points.length - 1)) * layout.plotW
  }

  const valueY = (value: number, yMax: number): number => {
    const max = Math.max(yMax, 1e-6)
    return layout.padT + layout.plotH - (value / max) * layout.plotH
  }

  const nearestIndex = (cssX: number): number => {
    if (points.length === 0) return 0
    if (points.length === 1) return 0
    const t = (cssX - layout.padL) / Math.max(layout.plotW, 1)
    const raw = Math.round(t * (points.length - 1))
    return Math.min(points.length - 1, Math.max(0, raw))
  }

  const currentValue = (index: number): number => {
    const point = points[index]
    if (!point) return 0
    return point.count + (point.cumulative - point.count) * blend.value
  }

  const lensRadius = (): number =>
    (layout.compact ? LENS_MOBILE : LENS_DESKTOP) / 2

  const announce = () => {
    const point = points[yearIndex]
    if (!point) return
    const value = currentValue(yearIndex)
    const rounded = Math.round(value)
    if (yearIndex === lastAnnounced && rounded === lastAnnouncedValue) return
    if (!springSettled(blend, 0.01) && yearIndex === lastAnnounced) return
    lastAnnounced = yearIndex
    lastAnnouncedValue = rounded
    const text = `${point.year}: ${format(rounded)}`
    live.textContent = text
    stage.setAttribute('aria-valuenow', String(point.year))
    stage.setAttribute('aria-valuetext', text)
  }

  const placePill = () => {
    const r = lensRadius() * stretch.value
    const x = lensX.value
    const y = lensY.value - r - 10
    const pillW = pill.offsetWidth || 88
    const left = Math.min(layout.cssW - pillW - 4, Math.max(4, x - pillW / 2))
    const top = Math.max(4, y - (pill.offsetHeight || 36))
    pill.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`
    pill.hidden = !lensVisible
    const point = points[yearIndex]
    if (point) {
      pillYear.textContent = String(point.year)
      pillValue.textContent = format(Math.round(currentValue(yearIndex)))
    }
  }

  const syncLensTarget = (immediate: boolean) => {
    if (points.length === 0) return
    const x = yearX(yearIndex)
    const y = valueY(currentValue(yearIndex), yMaxSpring.value)
    if (immediate || reduced) {
      snapSpring(lensX, x)
      snapSpring(lensY, y)
      snapSpring(stretch, 1)
      snapSpring(squash, 1)
      snapSpring(angle, 0)
    } else {
      lensX.target = x
      lensY.target = y
    }
  }

  const redrawChart = () => {
    palette = readPalette(canvas)
    drawChart(offCtx, layout, palette, points, format, {
      blend: blend.value,
      yMax: Math.max(yMaxSpring.value, 1e-6),
      progress: reduced ? 1 : drawProgress,
      values: valuesFor(blend.value),
    })
    chartDirty = false
    chartPixels = offCtx.getImageData(0, 0, offscreen.width, offscreen.height)
  }

  const paint = () => {
    if (chartDirty) redrawChart()
    visible.setTransform(1, 0, 0, 1, 0, 0)
    visible.drawImage(offscreen, 0, 0)
    if (lensVisible && points.length > 0) {
      if (!chartPixels) {
        chartPixels = offCtx.getImageData(
          0,
          0,
          offscreen.width,
          offscreen.height,
        )
      }
      lensImage = drawLens(
        visible,
        offscreen,
        chartPixels,
        lensCanvas,
        lensCtx,
        layout,
        lensX.value,
        lensY.value,
        lensRadius(),
        stretch.value,
        squash.value,
        angle.value,
        lensImage,
      )
    }
    placePill()
  }

  const needsMotion = (): boolean => {
    if (!inView || destroyed) return false
    if (!reduced && !drawnIn && drawProgress < 1) return true
    if (reduced) return false
    return (
      !springSettled(lensX) ||
      !springSettled(lensY) ||
      !springSettled(stretch, 0.01) ||
      !springSettled(squash, 0.01) ||
      !springSettled(angle, 0.01) ||
      !springSettled(blend, 0.002) ||
      !springSettled(yMaxSpring, 0.4)
    )
  }

  const stop = () => {
    running = false
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    lastFrame = 0
  }

  const tick = (now: number) => {
    if (!running || destroyed) return
    const dt =
      lastFrame === 0 ? 1 / 60 : Math.min((now - lastFrame) / 1000, 0.05)
    lastFrame = now

    if (!reduced && !drawnIn) {
      if (drawStarted === 0) drawStarted = now
      const t = Math.min(1, (now - drawStarted) / DRAW_MS)
      drawProgress = 1 - (1 - t) ** 3
      chartDirty = true
      if (t >= 1) drawnIn = true
    }

    if (!reduced) {
      stepSpring(blend, dt, 11, 0.68)
      yMaxSpring.target = maxForBlend(blend.value)
      stepSpring(yMaxSpring, dt, 10, 0.78)
      stepSpring(lensX, dt, 18, 1)
      stepSpring(lensY, dt, 16, 1)
      stretch.target = 1
      squash.target = 1
      stepSpring(stretch, dt, 14, 0.72)
      stepSpring(squash, dt, 14, 0.72)
      stepSpring(angle, dt, 12, 1)
      if (lensHeld) {
        const speed = Math.min(1, Math.abs(velocityX) / 1400)
        stretch.target = 1 + speed * 0.22
        squash.target = 1 - speed * 0.12
        angle.target = velocityX >= 0 ? 0 : Math.PI
        velocityX *= 0.82
      }
      lensY.target = valueY(currentValue(yearIndex), yMaxSpring.value)
      if (!springSettled(blend, 0.002) || !springSettled(yMaxSpring, 0.4)) {
        chartDirty = true
      }
    }

    paint()
    announce()

    if (needsMotion()) {
      raf = requestAnimationFrame(tick)
    } else {
      stop()
      paint()
    }
  }

  const start = () => {
    if (destroyed || running || !inView) return
    if (document.visibilityState === 'hidden') return
    running = true
    lastFrame = 0
    raf = requestAnimationFrame(tick)
  }

  const kick = () => {
    if (!inView) {
      paint()
      return
    }
    if (reduced) {
      if (!drawnIn) {
        drawProgress = 1
        drawnIn = true
        chartDirty = true
      }
      paint()
      announce()
      return
    }
    if (needsMotion()) start()
    else paint()
  }

  const resize = (cssW: number, cssH: number, dpr: number) => {
    const nextW = Math.max(1, Math.round(cssW))
    const nextH = Math.max(1, Math.round(cssH))
    const nextDpr = Math.min(Math.max(dpr, 1), 2)
    layout = makeLayout(nextW, nextH, nextDpr)
    canvas.width = Math.round(nextW * nextDpr)
    canvas.height = Math.round(nextH * nextDpr)
    canvas.style.width = `${nextW}px`
    canvas.style.height = `${nextH}px`
    offscreen.width = canvas.width
    offscreen.height = canvas.height
    chartPixels = null
    visible.setTransform(nextDpr, 0, 0, nextDpr, 0, 0)
    offCtx.setTransform(nextDpr, 0, 0, nextDpr, 0, 0)
    chartDirty = true
    if (points.length > 0) {
      yMaxSpring.target = maxForBlend(blend.value)
      if (reduced || yMaxSpring.value <= 1)
        snapSpring(yMaxSpring, yMaxSpring.target)
      syncLensTarget(true)
    }
    kick()
  }

  return {
    setPoints(next) {
      points = next
      yearIndex = Math.max(0, next.length - 1)
      lastAnnounced = -1
      yMaxSpring.target = maxForBlend(blend.value)
      snapSpring(yMaxSpring, yMaxSpring.target)
      syncLensTarget(true)
      chartDirty = true
      kick()
    },
    setMode(next) {
      blend.target = next === 'cumulative' ? 1 : 0
      if (reduced) {
        snapSpring(blend, blend.target)
        snapSpring(yMaxSpring, maxForBlend(blend.value))
        chartDirty = true
        syncLensTarget(true)
      }
      lastAnnounced = -1
      kick()
    },
    setCopy(copy) {
      format = copy.format
      lastAnnounced = -1
      placePill()
      announce()
    },
    setReducedMotion(next) {
      reduced = next
      if (reduced) {
        drawProgress = 1
        drawnIn = true
        snapSpring(blend, blend.target)
        snapSpring(yMaxSpring, maxForBlend(blend.value))
        snapSpring(stretch, 1)
        snapSpring(squash, 1)
        snapSpring(angle, 0)
        syncLensTarget(true)
        stop()
        chartDirty = true
        paint()
      } else {
        kick()
      }
    },
    setInView(next) {
      inView = next
      if (!inView) {
        stop()
        return
      }
      if (!drawnIn && !reduced) kick()
      else kick()
    },
    resize,
    pointerAt(cssX, cssY) {
      if (points.length === 0) return
      const now = performance.now()
      if (lastPointerT > 0) {
        const dt = Math.max(8, now - lastPointerT)
        velocityX = ((cssX - lastPointerX) / dt) * 1000
      }
      lastPointerX = cssX
      lastPointerT = now
      lensHeld = true
      lensVisible = true
      yearIndex = nearestIndex(cssX)
      syncLensTarget(reduced)
      if (!reduced) {
        const speed = Math.min(1, Math.abs(velocityX) / 1400)
        stretch.value = 1 + speed * 0.22
        squash.value = 1 - speed * 0.12
        angle.value = velocityX >= 0 ? 0 : Math.PI
      }
      void cssY
      kick()
    },
    pointerLeave() {
      lensHeld = false
      velocityX = 0
      lastPointerT = 0
      stretch.target = 1
      squash.target = 1
      kick()
    },
    focusLens() {
      lensVisible = true
      syncLensTarget(reduced)
      kick()
    },
    blurLens() {
      if (!lensHeld) {
        lensVisible = false
        pill.hidden = true
        paint()
      }
    },
    moveYear(delta) {
      if (points.length === 0) return
      lensVisible = true
      yearIndex = Math.min(points.length - 1, Math.max(0, yearIndex + delta))
      syncLensTarget(reduced)
      kick()
    },
    jumpYear(edge) {
      if (points.length === 0) return
      lensVisible = true
      yearIndex = edge === 'home' ? 0 : points.length - 1
      syncLensTarget(reduced)
      kick()
    },
    destroy() {
      destroyed = true
      stop()
    },
  }
}

function makeLayout(cssW: number, cssH: number, dpr: number): Layout {
  const compact = cssW < 520
  const padL = compact ? 44 : 52
  const padR = compact ? 12 : 16
  const padT = compact ? 72 : 64
  const padB = 28
  return {
    cssW,
    cssH,
    dpr,
    padL,
    padR,
    padT,
    padB,
    plotW: Math.max(1, cssW - padL - padR),
    plotH: Math.max(1, cssH - padT - padB),
    compact,
  }
}

function readPalette(node: Element): Palette {
  const styles = getComputedStyle(node)
  const read = (name: string, fallback: string) =>
    styles.getPropertyValue(name).trim() || fallback
  return {
    paper: read('--paper', '#f6f3ec'),
    ink: read('--ink', '#1c1b19'),
    text: read('--text', '#1a1a1a'),
    secondary: read('--text-secondary', '#4a4741'),
    muted: read('--text-muted', '#5c5852'),
    border: read('--border', '#e0dfdc'),
    accent: read('--accent', '#c52e28'),
    surface: read('--surface', '#ffffff'),
  }
}

function drawChart(
  ctx: CanvasRenderingContext2D,
  layout: Layout,
  palette: Palette,
  points: YearPoint[],
  format: (value: number) => string,
  state: {
    blend: number
    yMax: number
    progress: number
    values: number[]
  },
) {
  const { cssW, cssH, dpr } = layout
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, cssW, cssH)
  ctx.fillStyle = palette.paper
  ctx.fillRect(0, 0, cssW, cssH)

  if (points.length === 0) return

  const yMax = state.yMax
  const yFor = (value: number) =>
    layout.padT + layout.plotH - (value / Math.max(yMax, 1e-6)) * layout.plotH
  const xFor = (index: number) =>
    points.length <= 1
      ? layout.padL + layout.plotW / 2
      : layout.padL + (index / (points.length - 1)) * layout.plotW

  ctx.strokeStyle = 'rgba(28, 27, 25, 0.07)'
  ctx.lineWidth = 1
  ctx.fillStyle = palette.muted
  ctx.font = '12px "Segoe UI", system-ui, sans-serif'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  for (const tick of [0, 0.25, 0.5, 0.75, 1]) {
    const y = yFor(tick * yMax)
    ctx.beginPath()
    ctx.moveTo(layout.padL, y)
    ctx.lineTo(cssW - layout.padR, y)
    ctx.stroke()
    if (tick === 0 || tick === 0.5 || tick === 1) {
      ctx.fillText(format(Math.round(tick * yMax)), layout.padL - 6, y)
    }
  }

  const yearTick = layout.compact ? 10 : 5
  ctx.strokeStyle = 'rgba(28, 27, 25, 0.05)'
  points.forEach((point, index) => {
    if (point.year % yearTick !== 0) return
    const x = xFor(index)
    ctx.beginPath()
    ctx.moveTo(x, layout.padT)
    ctx.lineTo(x, layout.padT + layout.plotH)
    ctx.stroke()
  })

  const curvePts: CurvePoint[] = points.map((_, index) => ({
    x: xFor(index),
    y: yFor(state.values[index] ?? 0),
  }))
  const tangents = monotoneTangents(curvePts)
  const samples = Math.max(points.length * 6, 48)
  const sampled: CurvePoint[] = []
  const x0 = curvePts[0]?.x ?? layout.padL
  const x1 = curvePts[curvePts.length - 1]?.x ?? layout.padL
  for (let i = 0; i <= samples; i += 1) {
    const x = x0 + ((x1 - x0) * i) / samples
    sampled.push({ x, y: sampleMonotone(curvePts, tangents, x) })
  }

  const clipX = layout.padL + layout.plotW * state.progress
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, clipX + 1, cssH)
  ctx.clip()

  ctx.beginPath()
  ctx.moveTo(sampled[0].x, yFor(0))
  for (const point of sampled) ctx.lineTo(point.x, point.y)
  ctx.lineTo(sampled[sampled.length - 1].x, yFor(0))
  ctx.closePath()
  const fill = ctx.createLinearGradient(
    0,
    layout.padT,
    0,
    layout.padT + layout.plotH,
  )
  fill.addColorStop(0, 'rgba(197, 46, 40, 0.28)')
  fill.addColorStop(1, 'rgba(197, 46, 40, 0.04)')
  ctx.fillStyle = fill
  ctx.fill()

  ctx.beginPath()
  sampled.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y)
    else ctx.lineTo(point.x, point.y)
  })
  ctx.strokeStyle = palette.accent
  ctx.lineWidth = 2
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.stroke()

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)'
  ctx.lineWidth = 0.8
  ctx.stroke()
  ctx.restore()

  const labelStep = layout.compact ? 30 : 10
  ctx.fillStyle = palette.secondary
  ctx.font = '12px "Segoe UI", system-ui, sans-serif'
  ctx.textBaseline = 'top'
  points.forEach((point, index) => {
    if (point.year % labelStep !== 0) return
    const x = xFor(index)
    const first = index < points.length * 0.08
    const last = index > points.length * 0.92
    ctx.textAlign = first ? 'left' : last ? 'right' : 'center'
    ctx.fillText(String(point.year), x, cssH - 20)
  })
}

function drawLens(
  dest: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  chartPixels: ImageData,
  lensCanvas: HTMLCanvasElement,
  lensCtx: CanvasRenderingContext2D,
  layout: Layout,
  cssX: number,
  cssY: number,
  radius: number,
  stretch: number,
  squash: number,
  angle: number,
  lensImage: ImageData | null,
): ImageData | null {
  const dpr = layout.dpr
  const rx = radius * stretch
  const ry = radius * squash
  const pad = 4
  const box = Math.ceil((Math.max(rx, ry) + pad) * 2)
  const pixel = Math.max(2, Math.round(box * dpr))
  if (lensCanvas.width !== pixel || lensCanvas.height !== pixel) {
    lensCanvas.width = pixel
    lensCanvas.height = pixel
    lensImage = null
  }

  const srcX = cssX * dpr
  const srcY = cssY * dpr
  const readW = chartPixels.width
  const readH = chartPixels.height
  if (readW <= 1 || readH <= 1) return lensImage

  if (!lensImage || lensImage.width !== pixel || lensImage.height !== pixel) {
    lensImage = lensCtx.createImageData(pixel, pixel)
  }
  const srcData = chartPixels.data
  const dst = lensImage.data
  const cx = pixel / 2
  const cy = pixel / 2
  const rxPx = rx * dpr
  const ryPx = ry * dpr
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const sample = SAMPLE

  dest.save()
  dest.setTransform(1, 0, 0, 1, 0, 0)
  dest.beginPath()
  dest.ellipse(srcX, srcY, rxPx, ryPx, angle, 0, Math.PI * 2)
  dest.clip()
  dest.translate(srcX, srcY)
  dest.rotate(angle)
  dest.scale(MAGNIFY, MAGNIFY)
  dest.rotate(-angle)
  dest.drawImage(source, -srcX, -srcY)
  dest.restore()

  dest.save()
  dest.setTransform(1, 0, 0, 1, 0, 0)
  dest.beginPath()
  dest.ellipse(srcX, srcY, rxPx, ryPx, angle, 0, Math.PI * 2)
  dest.shadowColor = 'rgba(28, 27, 25, 0.18)'
  dest.shadowBlur = 12 * dpr
  dest.shadowOffsetY = 3 * dpr
  dest.strokeStyle = 'rgba(28, 27, 25, 0.04)'
  dest.lineWidth = 1
  dest.stroke()
  dest.restore()

  dst.fill(0)

  for (let py = 0; py < pixel; py += 1) {
    for (let px = 0; px < pixel; px += 1) {
      const dx = px + 0.5 - cx
      const dy = py + 0.5 - cy
      const lx = dx * cos + dy * sin
      const ly = -dx * sin + dy * cos
      const nx = lx / rxPx
      const ny = ly / ryPx
      const r2 = nx * nx + ny * ny
      const i = (py * pixel + px) * 4
      if (r2 > 1 || r2 < 0.46) continue
      const r = Math.sqrt(r2)
      const z = Math.sqrt(Math.max(0, 1 - r2))
      const bend = 1 - z
      const rim = smoothstep(0.52, 1, r)
      const scale =
        1 / MAGNIFY + (1 - 1 / MAGNIFY) * bend ** 0.85 + rim * 0.42 * r
      const sx = srcX + dx * scale
      const sy = srcY + dy * scale
      let rr: number
      let gg: number
      let bb: number
      if (r > 0.62) {
        const chroma = 0.018 + rim * 0.11
        bilinearInto(
          sample,
          srcData,
          readW,
          readH,
          srcX + dx * scale * (1 + chroma),
          srcY + dy * scale * (1 + chroma),
        )
        rr = sample.r
        bilinearInto(sample, srcData, readW, readH, sx, sy)
        gg = sample.g
        bilinearInto(
          sample,
          srcData,
          readW,
          readH,
          srcX + dx * scale * (1 - chroma),
          srcY + dy * scale * (1 - chroma),
        )
        bb = sample.b
      } else {
        bilinearInto(sample, srcData, readW, readH, sx, sy)
        rr = sample.r
        gg = sample.g
        bb = sample.b
      }
      const highlight = Math.max(0, -nx * 0.45 - ny * 0.85) * rim
      const shade = Math.max(0, nx * 0.35 + ny * 0.8) * rim
      dst[i] = clampByte(rr + highlight * 86 - shade * 48)
      dst[i + 1] = clampByte(gg + highlight * 88 - shade * 48)
      dst[i + 2] = clampByte(bb + highlight * 92 - shade * 44)
      dst[i + 3] = Math.round(255 * (1 - smoothstep(0.94, 1, r)))
    }
  }

  lensCtx.putImageData(lensImage, 0, 0)

  dest.save()
  dest.setTransform(1, 0, 0, 1, 0, 0)
  dest.drawImage(
    lensCanvas,
    Math.round(cssX * dpr - pixel / 2),
    Math.round(cssY * dpr - pixel / 2),
  )

  dest.translate(cssX * dpr, cssY * dpr)
  dest.rotate(angle)
  dest.scale(rxPx, ryPx)
  dest.beginPath()
  dest.arc(0, 0, 1, 0, Math.PI * 2)
  dest.strokeStyle = 'rgba(255, 255, 255, 0.42)'
  dest.lineWidth = 1.6 / Math.max(rxPx, ryPx)
  dest.stroke()
  dest.beginPath()
  dest.arc(0, 0, 0.9, -2.55, -0.55)
  dest.strokeStyle = 'rgba(255, 255, 255, 0.88)'
  dest.lineWidth = 2.4 / Math.max(rxPx, ryPx)
  dest.stroke()
  dest.beginPath()
  dest.arc(0, 0, 0.9, 0.45, 2.2)
  dest.strokeStyle = 'rgba(28, 27, 25, 0.16)'
  dest.lineWidth = 2.1 / Math.max(rxPx, ryPx)
  dest.stroke()
  dest.restore()
  dest.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0)
  return lensImage
}

const SAMPLE = { r: 0, g: 0, b: 0 }

function bilinearInto(
  out: { r: number; g: number; b: number },
  data: Uint8ClampedArray,
  width: number,
  height: number,
  x: number,
  y: number,
): void {
  const x0 = Math.max(0, Math.min(width - 1, Math.floor(x)))
  const y0 = Math.max(0, Math.min(height - 1, Math.floor(y)))
  const x1 = Math.max(0, Math.min(width - 1, x0 + 1))
  const y1 = Math.max(0, Math.min(height - 1, y0 + 1))
  const tx = Math.max(0, Math.min(1, x - x0))
  const ty = Math.max(0, Math.min(1, y - y0))
  const i00 = (y0 * width + x0) * 4
  const i10 = (y0 * width + x1) * 4
  const i01 = (y1 * width + x0) * 4
  const i11 = (y1 * width + x1) * 4
  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  out.r = mix(mix(data[i00], data[i10], tx), mix(data[i01], data[i11], tx), ty)
  out.g = mix(
    mix(data[i00 + 1], data[i10 + 1], tx),
    mix(data[i01 + 1], data[i11 + 1], tx),
    ty,
  )
  out.b = mix(
    mix(data[i00 + 2], data[i10 + 2], tx),
    mix(data[i01 + 2], data[i11 + 2], tx),
    ty,
  )
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)))
}
