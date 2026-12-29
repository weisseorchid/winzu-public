/** Two-body eclipse field. Canvas 2D, no React state per frame. */

export type UmbraPhase =
  'separation' | 'convergence' | 'totality' | 'reemergence'

export interface UmbraEngine {
  resize: (cssWidth: number, cssHeight: number, dpr: number) => void
  setPace: (pace: number) => void
  frame: (dt: number) => void
  drawStatic: () => void
  coverage: () => number
  destroy: () => void
}

export const UMBRA_CYCLE_SECONDS = 78
export const LUMEN_ORBIT = 0.46
export const UMBRA_ORBIT = 0.54
export const LUMEN_RADIUS = 0.145
export const UMBRA_RADIUS = 0.245
export const LUMEN_OMEGA = (Math.PI * 2) / 172
export const UMBRA_OMEGA = (Math.PI * 2) / UMBRA_CYCLE_SECONDS - LUMEN_OMEGA
export const LUMEN_PHASE = 0.72
export const UMBRA_PHASE =
  LUMEN_PHASE + ((Math.PI * 2) / UMBRA_CYCLE_SECONDS) * 17

const DPR_CAP = 2
const FIT_PAD = 0.14
const STATIC_TIME = 11.2
const WORLD_TAU = 1.35
const IVORY = { r: 246, g: 243, b: 236 }
const NIGHT = { r: 12, g: 11, b: 10 }
const LUMEN_FILL = '#f8f1e4'
const UMBRA_FILL = '#12110f'
const COVER_EPS = 0.004

type Rgb = { r: number; g: number; b: number }

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return {
    r: Math.round(lerp(a.r, b.r, t)),
    g: Math.round(lerp(a.g, b.g, t)),
    b: Math.round(lerp(a.b, b.b, t)),
  }
}

function rgbCss(color: Rgb) {
  return `rgb(${color.r}, ${color.g}, ${color.b})`
}

function smoothstep(edge0: number, edge1: number, value: number) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

/** Exact intersection area of two discs. */
export function circleIntersectionArea(
  radiusA: number,
  radiusB: number,
  distance: number,
) {
  if (distance >= radiusA + radiusB) return 0
  if (distance <= Math.abs(radiusA - radiusB)) {
    const inner = Math.min(radiusA, radiusB)
    return Math.PI * inner * inner
  }
  const a2 = radiusA * radiusA
  const b2 = radiusB * radiusB
  const d = distance
  const alpha = Math.acos(clamp((d * d + a2 - b2) / (2 * d * radiusA), -1, 1))
  const beta = Math.acos(clamp((d * d + b2 - a2) / (2 * d * radiusB), -1, 1))
  const lens =
    0.5 *
    Math.sqrt(
      Math.max(
        0,
        (-d + radiusA + radiusB) *
          (d + radiusA - radiusB) *
          (d - radiusA + radiusB) *
          (d + radiusA + radiusB),
      ),
    )
  return a2 * alpha + b2 * beta - lens
}

export function umbraCoverage(time: number) {
  const theta1 = LUMEN_OMEGA * time + LUMEN_PHASE
  const theta2 = -UMBRA_OMEGA * time + UMBRA_PHASE
  const x1 = LUMEN_ORBIT * Math.cos(theta1)
  const y1 = LUMEN_ORBIT * Math.sin(theta1)
  const x2 = UMBRA_ORBIT * Math.cos(theta2)
  const y2 = UMBRA_ORBIT * Math.sin(theta2)
  const distance = Math.hypot(x1 - x2, y1 - y2)
  const overlap = circleIntersectionArea(LUMEN_RADIUS, UMBRA_RADIUS, distance)
  return clamp(overlap / (Math.PI * LUMEN_RADIUS * LUMEN_RADIUS), 0, 1)
}

export function umbraPhase(coverage: number, previous: number): UmbraPhase {
  if (coverage >= 1 - COVER_EPS) return 'totality'
  if (coverage <= COVER_EPS) return 'separation'
  return coverage >= previous ? 'convergence' : 'reemergence'
}

export function createUmbraEngine(canvas: HTMLCanvasElement): UmbraEngine {
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('UMBRA requires a 2D canvas context')

  let cssWidth = 1
  let cssHeight = 1
  let dpr = 1
  let ready = false
  let elapsed = 0
  let pace = 1
  let world = 0
  let lastCoverage = 0

  const applySize = (
    nextWidth: number,
    nextHeight: number,
    nextDpr: number,
  ) => {
    const width = Math.max(1, nextWidth)
    const height = Math.max(1, nextHeight)
    const nextPixelRatio = clamp(nextDpr, 1, DPR_CAP)
    if (
      ready &&
      width === cssWidth &&
      height === cssHeight &&
      nextPixelRatio === dpr
    ) {
      return
    }
    cssWidth = width
    cssHeight = height
    dpr = nextPixelRatio
    canvas.width = Math.max(1, Math.round(cssWidth * dpr))
    canvas.height = Math.max(1, Math.round(cssHeight * dpr))
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ready = true
  }

  const layout = () => {
    const outer = Math.max(
      LUMEN_ORBIT + LUMEN_RADIUS,
      UMBRA_ORBIT + UMBRA_RADIUS,
    )
    const avail = Math.min(cssWidth, cssHeight) * (1 - FIT_PAD * 2)
    const scale = avail / (outer * 2)
    return {
      cx: cssWidth * 0.5,
      cy: cssHeight * 0.5,
      scale,
    }
  }

  const drawDisc = (x: number, y: number, radius: number, fill: string) => {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fillStyle = fill
    ctx.fill()
  }

  const drawScene = (time: number, coverage: number, night: number) => {
    if (!ready) return
    const { cx, cy, scale } = layout()
    const theta1 = LUMEN_OMEGA * time + LUMEN_PHASE
    const theta2 = -UMBRA_OMEGA * time + UMBRA_PHASE
    const lumenX = cx + LUMEN_ORBIT * Math.cos(theta1) * scale
    const lumenY = cy + LUMEN_ORBIT * Math.sin(theta1) * scale
    const umbraX = cx + UMBRA_ORBIT * Math.cos(theta2) * scale
    const umbraY = cy + UMBRA_ORBIT * Math.sin(theta2) * scale
    const lumenR = LUMEN_RADIUS * scale
    const umbraR = UMBRA_RADIUS * scale
    const background = mixRgb(IVORY, NIGHT, night)

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = rgbCss(background)
    ctx.fillRect(0, 0, cssWidth, cssHeight)

    drawDisc(lumenX, lumenY, lumenR, LUMEN_FILL)
    drawDisc(umbraX, umbraY, umbraR, UMBRA_FILL)

    const totality = smoothstep(0.9, 1, coverage)
    const rim = Math.max(night * 0.55, totality)
    if (rim > 0.02) {
      ctx.beginPath()
      ctx.arc(umbraX, umbraY, umbraR + 0.6, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(246, 243, 236, ${0.08 + 0.28 * rim})`
      ctx.lineWidth = 1.15
      ctx.stroke()
    }
    if (totality > 0.04) {
      ctx.beginPath()
      ctx.arc(umbraX, umbraY, umbraR + 2.4, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(248, 241, 228, ${0.1 * totality})`
      ctx.lineWidth = 1
      ctx.stroke()
    }
  }

  const stepWorld = (coverage: number, dt: number, instant: boolean) => {
    const target = smoothstep(0.02, 0.98, coverage)
    if (instant) {
      world = target
      return
    }
    const alpha = 1 - Math.exp(-Math.max(dt, 0) / WORLD_TAU)
    world += (target - world) * alpha
  }

  return {
    resize(cssW, cssH, nextDpr) {
      applySize(cssW, cssH, nextDpr)
    },
    setPace(next) {
      pace = clamp(next, 0.25, 16)
    },
    frame(dt) {
      if (!ready) return
      const step = clamp(dt, 0.008, 0.05) * pace
      elapsed += step
      const coverage = umbraCoverage(elapsed)
      stepWorld(coverage, step, false)
      lastCoverage = coverage
      drawScene(elapsed, coverage, world)
    },
    drawStatic() {
      elapsed = STATIC_TIME
      const coverage = umbraCoverage(elapsed)
      lastCoverage = coverage
      stepWorld(coverage, 0, true)
      drawScene(elapsed, coverage, world)
    },
    coverage() {
      return lastCoverage
    },
    destroy() {
      ready = false
    },
  }
}
