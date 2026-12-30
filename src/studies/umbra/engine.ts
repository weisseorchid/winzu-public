/** Two-body eclipse field. Canvas 2D, no React state per frame. */

export type UmbraPhase =
  'separation' | 'convergence' | 'totality' | 'reemergence'

export interface UmbraEngine {
  resize: (cssWidth: number, cssHeight: number, dpr: number) => void
  setPace: (pace: number) => void
  frame: (dt: number) => void
  drawStatic: () => void
  coverage: () => number
  night: () => number
  destroy: () => void
}

export const UMBRA_CYCLE_SECONDS = 78
export const LUMEN_ORBIT = 0.38
export const UMBRA_ORBIT = 0.38
export const LUMEN_RADIUS = 0.27
export const RING_CSS_PX = 1
export const LUMEN_OMEGA = (Math.PI * 2) / 172
export const UMBRA_OMEGA = (Math.PI * 2) / UMBRA_CYCLE_SECONDS - LUMEN_OMEGA
export const CONJUNCTION_TIME = 22
export const CONJUNCTION_ANGLE = 0
export const LUMEN_PHASE = CONJUNCTION_ANGLE - LUMEN_OMEGA * CONJUNCTION_TIME
export const UMBRA_PHASE =
  LUMEN_PHASE + ((Math.PI * 2) / UMBRA_CYCLE_SECONDS) * CONJUNCTION_TIME

const DPR_CAP = 2
const FIT_PAD = 0.1
const STATIC_TIME = 16
const WORLD_TAU = 1.35
const IVORY = { r: 246, g: 243, b: 236 }
const NIGHT = { r: 12, g: 11, b: 10 }
const LUMEN_RGB = { r: 255, g: 255, b: 255 }
const UMBRA_RGB = { r: 18, g: 17, b: 15 }
const EDGE_RGB = { r: 28, g: 27, b: 25 }
const EDGE_ALPHA = 0.22
const HAIRLINE_NIGHT = 0.42
const COVER_EPS = 0.004
const COINCIDE_CSS_PX = 0.35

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

function snapPixelCenter(device: number) {
  return Math.round(device - 0.5) + 0.5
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

export function umbraCoverage(
  time: number,
  lumenRadius: number,
  umbraRadius: number,
  scale: number,
) {
  const theta1 = LUMEN_OMEGA * time + LUMEN_PHASE
  const theta2 = -UMBRA_OMEGA * time + UMBRA_PHASE
  const x1 = LUMEN_ORBIT * Math.cos(theta1)
  const y1 = LUMEN_ORBIT * Math.sin(theta1)
  const x2 = UMBRA_ORBIT * Math.cos(theta2)
  const y2 = UMBRA_ORBIT * Math.sin(theta2)
  const distance = Math.hypot(x1 - x2, y1 - y2) * scale
  const lumenArea = Math.PI * lumenRadius * lumenRadius
  if (lumenArea <= 0) return 0
  const overlap = circleIntersectionArea(lumenRadius, umbraRadius, distance)
  const raw = clamp(overlap / lumenArea, 0, 1)
  const maxCoverage =
    lumenRadius > 0
      ? (umbraRadius * umbraRadius) / (lumenRadius * lumenRadius)
      : 0
  if (maxCoverage <= 0) return 0
  return clamp(raw / maxCoverage, 0, 1)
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
    const width = Math.max(1, Math.floor(nextWidth))
    const height = Math.max(1, Math.floor(nextHeight))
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
    canvas.style.width = `${cssWidth}px`
    canvas.style.height = `${cssHeight}px`
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.imageSmoothingEnabled = false
    ready = true
  }

  const layout = () => {
    const outer = LUMEN_ORBIT + LUMEN_RADIUS
    const avail = Math.min(cssWidth, cssHeight) * (1 - FIT_PAD * 2)
    const scale = avail / (outer * 2)
    const lumenRadiusPx = LUMEN_RADIUS * scale
    const umbraRadiusPx = Math.max(0, lumenRadiusPx - RING_CSS_PX)
    const ringDevice = Math.max(1, Math.round(dpr * RING_CSS_PX))
    const lumenDevice = Math.max(
      ringDevice + 1,
      Math.round(lumenRadiusPx * dpr),
    )
    let umbraDevice = Math.max(1, Math.round(umbraRadiusPx * dpr))
    if (lumenDevice - umbraDevice !== ringDevice) {
      umbraDevice = Math.max(1, lumenDevice - ringDevice)
    }
    return {
      cx: cssWidth * 0.5,
      cy: cssHeight * 0.5,
      scale,
      lumenRadiusPx: lumenDevice / dpr,
      umbraRadiusPx: umbraDevice / dpr,
      lumenDevice,
      umbraDevice,
      ringDevice,
    }
  }

  const currentCoverage = (time: number) => {
    const { scale, lumenRadiusPx, umbraRadiusPx } = layout()
    return umbraCoverage(time, lumenRadiusPx, umbraRadiusPx, scale)
  }

  const fillDisc = (cx: number, cy: number, radius: number, fill: string) => {
    const r2 = radius * radius
    const minY = Math.max(0, Math.floor(cy - radius - 1))
    const maxY = Math.min(canvas.height - 1, Math.ceil(cy + radius + 1))
    ctx.fillStyle = fill
    for (let y = minY; y <= maxY; y += 1) {
      const dy = y + 0.5 - cy
      const span = r2 - dy * dy
      if (span < 0) continue
      const dx = Math.sqrt(span)
      const x0 = Math.max(0, Math.ceil(cx - dx - 0.5))
      const x1 = Math.min(canvas.width - 1, Math.floor(cx + dx - 0.5))
      if (x1 >= x0) ctx.fillRect(x0, y, x1 - x0 + 1, 1)
    }
  }

  const paintDiscField = (
    lumenX: number,
    lumenY: number,
    umbraX: number,
    umbraY: number,
    lumenR: number,
    umbraR: number,
    ring: number,
    background: Rgb,
    hairline: boolean,
  ) => {
    if (hairline) {
      const edge = mixRgb(background, EDGE_RGB, EDGE_ALPHA)
      fillDisc(lumenX, lumenY, lumenR + ring, rgbCss(edge))
    }
    fillDisc(lumenX, lumenY, lumenR, rgbCss(LUMEN_RGB))
    fillDisc(umbraX, umbraY, umbraR, rgbCss(UMBRA_RGB))
  }

  const drawScene = (time: number, night: number) => {
    if (!ready) return
    const { cx, cy, scale, lumenDevice, umbraDevice, ringDevice } = layout()
    const theta1 = LUMEN_OMEGA * time + LUMEN_PHASE
    const theta2 = -UMBRA_OMEGA * time + UMBRA_PHASE
    let lumenX = (cx + LUMEN_ORBIT * Math.cos(theta1) * scale) * dpr
    let lumenY = (cy + LUMEN_ORBIT * Math.sin(theta1) * scale) * dpr
    let umbraX = (cx + UMBRA_ORBIT * Math.cos(theta2) * scale) * dpr
    let umbraY = (cy + UMBRA_ORBIT * Math.sin(theta2) * scale) * dpr
    const gap = Math.hypot(lumenX - umbraX, lumenY - umbraY)
    if (gap <= COINCIDE_CSS_PX * dpr) {
      const sharedX = snapPixelCenter((lumenX + umbraX) * 0.5)
      const sharedY = snapPixelCenter((lumenY + umbraY) * 0.5)
      lumenX = sharedX
      lumenY = sharedY
      umbraX = sharedX
      umbraY = sharedY
    }
    const background = mixRgb(IVORY, NIGHT, night)

    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = rgbCss(background)
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    paintDiscField(
      lumenX,
      lumenY,
      umbraX,
      umbraY,
      lumenDevice,
      umbraDevice,
      ringDevice,
      background,
      night < HAIRLINE_NIGHT,
    )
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
      const step = clamp(dt, 0.008, 0.12) * pace
      elapsed += step
      const coverage = currentCoverage(elapsed)
      stepWorld(coverage, step, false)
      lastCoverage = coverage
      drawScene(elapsed, world)
    },
    drawStatic() {
      elapsed = STATIC_TIME
      const coverage = currentCoverage(elapsed)
      lastCoverage = coverage
      stepWorld(coverage, 0, true)
      drawScene(elapsed, world)
    },
    coverage() {
      return lastCoverage
    },
    night() {
      return world
    },
    destroy() {
      ready = false
    },
  }
}
