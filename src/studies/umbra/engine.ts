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
const LUMEN_FILL = '#ffffff'
const UMBRA_FILL = '#12110f'
const EDGE_RGB = { r: 28, g: 27, b: 25 }
const EDGE_ALPHA = 0.22
const HAIRLINE_NIGHT = 0.42
const COVER_EPS = 0.004
const LOCK_DISTANCE_CSS_PX = 1.5
const LOCK_EASE_SECONDS = 0.4
const LOCK_HOLD_SECONDS = 3.5
const LOCK_RELEASE_SECONDS = 3

type Rgb = { r: number; g: number; b: number }
type LockPhase = 'free' | 'engaging' | 'held' | 'releasing'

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

export function umbraPhase(coverage: number, previous: number): UmbraPhase {
  if (coverage >= 1 - COVER_EPS) return 'totality'
  if (coverage <= COVER_EPS) return 'separation'
  return coverage >= previous ? 'convergence' : 'reemergence'
}

// #region gallery
function orbitPoint(time: number, orbit: number, omega: number, phase: number) {
  const theta = omega * time + phase
  return {
    x: orbit * Math.cos(theta),
    y: orbit * Math.sin(theta),
  }
}

export function umbraCoverage(
  lumenRadius: number,
  umbraRadius: number,
  distance: number,
) {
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
// #endregion gallery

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
  let lockPhase: LockPhase = 'free'
  let lockStarted = 0
  let lockAmount = 0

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
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.imageSmoothingEnabled = true
    ready = true
  }

  const layout = () => {
    const outer = LUMEN_ORBIT + LUMEN_RADIUS
    const avail = Math.min(cssWidth, cssHeight) * (1 - FIT_PAD * 2)
    const scale = avail / (outer * 2)
    const lumenRadiusPx = LUMEN_RADIUS * scale
    const umbraRadiusPx = Math.max(0, lumenRadiusPx - RING_CSS_PX)
    return {
      cx: cssWidth * 0.5,
      cy: cssHeight * 0.5,
      scale,
      lumenRadiusPx,
      umbraRadiusPx,
    }
  }

  const truePositions = (time: number) => {
    const { cx, cy, scale } = layout()
    const lumen = orbitPoint(time, LUMEN_ORBIT, LUMEN_OMEGA, LUMEN_PHASE)
    const umbra = orbitPoint(time, UMBRA_ORBIT, -UMBRA_OMEGA, UMBRA_PHASE)
    return {
      lumenX: cx + lumen.x * scale,
      lumenY: cy + lumen.y * scale,
      umbraX: cx + umbra.x * scale,
      umbraY: cy + umbra.y * scale,
    }
  }

  const resetLock = () => {
    lockPhase = 'free'
    lockStarted = 0
    lockAmount = 0
  }

  const stepLock = (time: number, distance: number) => {
    if (lockPhase === 'free') {
      if (distance <= LOCK_DISTANCE_CSS_PX) {
        lockPhase = 'engaging'
        lockStarted = time
      } else {
        lockAmount = 0
        return
      }
    }

    const age = time - lockStarted
    if (lockPhase === 'engaging') {
      lockAmount = smoothstep(0, LOCK_EASE_SECONDS, age)
      if (age >= LOCK_EASE_SECONDS) {
        lockPhase = 'held'
        lockStarted = time
        lockAmount = 1
      }
      return
    }
    if (lockPhase === 'held') {
      lockAmount = 1
      if (age >= LOCK_HOLD_SECONDS) {
        lockPhase = 'releasing'
        lockStarted = time
      }
      return
    }
    lockAmount = 1 - smoothstep(0, LOCK_RELEASE_SECONDS, age)
    if (age >= LOCK_RELEASE_SECONDS) resetLock()
  }

  const drawnScene = (time: number, advanceLock: boolean) => {
    const pose = truePositions(time)
    const distance = Math.hypot(
      pose.lumenX - pose.umbraX,
      pose.lumenY - pose.umbraY,
    )
    if (advanceLock) stepLock(time, distance)
    const umbraX = lerp(pose.umbraX, pose.lumenX, lockAmount)
    const umbraY = lerp(pose.umbraY, pose.lumenY, lockAmount)
    return {
      ...pose,
      umbraX,
      umbraY,
      distance: Math.hypot(pose.lumenX - umbraX, pose.lumenY - umbraY),
    }
  }

  const coverageFor = (time: number, advanceLock: boolean) => {
    const { lumenRadiusPx, umbraRadiusPx } = layout()
    const scene = drawnScene(time, advanceLock)
    return umbraCoverage(lumenRadiusPx, umbraRadiusPx, scene.distance)
  }

  const drawDisc = (x: number, y: number, radius: number, fill: string) => {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fillStyle = fill
    ctx.fill()
  }

  const drawScene = (time: number, night: number, advanceLock: boolean) => {
    if (!ready) return
    const { lumenRadiusPx, umbraRadiusPx } = layout()
    const scene = drawnScene(time, advanceLock)
    const background = mixRgb(IVORY, NIGHT, night)

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.imageSmoothingEnabled = true
    ctx.fillStyle = rgbCss(background)
    ctx.fillRect(0, 0, cssWidth, cssHeight)

    drawDisc(scene.lumenX, scene.lumenY, lumenRadiusPx, LUMEN_FILL)
    if (night < HAIRLINE_NIGHT) {
      const edge = mixRgb(background, EDGE_RGB, EDGE_ALPHA)
      ctx.beginPath()
      ctx.arc(scene.lumenX, scene.lumenY, lumenRadiusPx, 0, Math.PI * 2)
      ctx.strokeStyle = rgbCss(edge)
      ctx.lineWidth = 1
      ctx.stroke()
    }
    drawDisc(scene.umbraX, scene.umbraY, umbraRadiusPx, UMBRA_FILL)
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
      const coverage = coverageFor(elapsed, true)
      stepWorld(coverage, step, false)
      lastCoverage = coverage
      drawScene(elapsed, world, false)
    },
    drawStatic() {
      resetLock()
      elapsed = STATIC_TIME
      const coverage = coverageFor(elapsed, false)
      lastCoverage = coverage
      stepWorld(coverage, 0, true)
      drawScene(elapsed, world, false)
    },
    coverage() {
      return lastCoverage
    },
    night() {
      return world
    },
    destroy() {
      ready = false
      resetLock()
    },
  }
}
