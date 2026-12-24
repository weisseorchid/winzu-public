/** Autonomous two-brush ink simulation. No pointer input. Brushes stay invisible. */

const VERMILION = '#C52E28'
const CHARCOAL = '#252321'

const BRISTLE_COUNT = 36
const DPR_CAP = 2
const FADE_EVERY = 2
const FADE_ALPHA = 0.024
const GHOST_SCRUB_EVERY = 90
const GHOST_ALPHA_CUTOFF = 12
const BRUSH_SCALE = 1.72

type BrushKind = 'vermilion' | 'charcoal'
type GesturePhase = 'travel' | 'touch' | 'paint' | 'lift'

interface Bristle {
  across: number
  length: number
  x: number
  y: number
  px: number
  py: number
  vx: number
  vy: number
  ink: number
  seed: number
}

interface Point {
  x: number
  y: number
}

interface Sweep {
  x0: number
  y0: number
  x1: number
  y1: number
  x2: number
  y2: number
  corner: boolean
}

interface Brush {
  kind: BrushKind
  x: number
  y: number
  vx: number
  vy: number
  heading: number
  flexHeading: number
  tilt: number
  speed: number
  pressure: number
  ink: number
  phase: number
  gesture: GesturePhase
  gestureTime: number
  gestureDuration: number
  contact: number
  strokeTravel: number
  ribbonHalf: number
  hasRibbon: boolean
  prevLeft: Point
  prevRight: Point
  prevCenter: Point
  bristles: Bristle[]
  sweep: Sweep
  travelFromX: number
  travelFromY: number
  sweepIndex: number
}

export interface GesturesEngine {
  resize: (cssWidth: number, cssHeight: number, dpr: number) => void
  frame: (dt: number) => void
  drawStatic: () => void
  destroy: () => void
}

interface EngineCanvases {
  visible: HTMLCanvasElement
  ink: HTMLCanvasElement
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function hash(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453
  return x - Math.floor(x)
}

function wrapAngle(angle: number) {
  let wrapped = angle
  while (wrapped > Math.PI) wrapped -= Math.PI * 2
  while (wrapped < -Math.PI) wrapped += Math.PI * 2
  return wrapped
}

function smoothstep(t: number) {
  const x = clamp(t, 0, 1)
  return x * x * (3 - 2 * x)
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '')
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ]
}

const VERMILION_RGB = hexToRgb(VERMILION)
const CHARCOAL_RGB = hexToRgb(CHARCOAL)

function makeBristles(kind: BrushKind): Bristle[] {
  const bristles: Bristle[] = []
  for (let i = 0; i < BRISTLE_COUNT; i += 1) {
    const t = i / (BRISTLE_COUNT - 1)
    bristles.push({
      across: (t - 0.5) * 2,
      length: 0.82 + hash(i * 13.1 + (kind === 'charcoal' ? 5 : 1)) * 0.28,
      x: 0,
      y: 0,
      px: 0,
      py: 0,
      vx: 0,
      vy: 0,
      ink: 0.92,
      seed: hash(i * 91.7 + (kind === 'charcoal' ? 4 : 1)),
    })
  }
  return bristles
}

function makeBrush(
  kind: BrushKind,
  x: number,
  y: number,
  heading: number,
): Brush {
  const startGesture: GesturePhase = kind === 'vermilion' ? 'touch' : 'travel'
  return {
    kind,
    x,
    y,
    vx: Math.cos(heading) * (kind === 'vermilion' ? 86 : 48),
    vy: Math.sin(heading) * (kind === 'vermilion' ? 86 : 48),
    heading,
    flexHeading: heading,
    tilt: 0.4,
    speed: kind === 'vermilion' ? 86 : 48,
    pressure: 0.72,
    ink: 1,
    phase: kind === 'vermilion' ? 0.15 : 1.9,
    gesture: startGesture,
    gestureTime: 0,
    gestureDuration: kind === 'vermilion' ? 0.14 : 0.62,
    contact: kind === 'vermilion' ? 0.08 : 0,
    strokeTravel: 0,
    ribbonHalf: 0,
    hasRibbon: false,
    prevLeft: { x: 0, y: 0 },
    prevRight: { x: 0, y: 0 },
    prevCenter: { x: 0, y: 0 },
    bristles: makeBristles(kind),
    sweep: { x0: 0, y0: 0, x1: 0, y1: 0, x2: 0, y2: 0, corner: false },
    travelFromX: 0,
    travelFromY: 0,
    sweepIndex: kind === 'vermilion' ? 0 : 3,
  }
}

function quad(a: number, c: number, b: number, t: number) {
  const u = 1 - t
  return u * u * a + 2 * u * t * c + t * t * b
}

function sampleSweep(sweep: Sweep, t: number): Point {
  const u = clamp(t, 0, 1)
  if (!sweep.corner) {
    return {
      x: quad(sweep.x0, sweep.x1, sweep.x2, u),
      y: quad(sweep.y0, sweep.y1, sweep.y2, u),
    }
  }
  if (u < 0.5) {
    const local = u * 2
    return {
      x: lerp(sweep.x0, sweep.x1, local),
      y: lerp(sweep.y0, sweep.y1, local),
    }
  }
  const local = (u - 0.5) * 2
  return {
    x: lerp(sweep.x1, sweep.x2, local),
    y: lerp(sweep.y1, sweep.y2, local),
  }
}

function charcoalProgress(u: number) {
  const t = clamp(u, 0, 1)
  if (t < 0.46) return (t / 0.46) * 0.48
  if (t < 0.54) return 0.48 + ((t - 0.46) / 0.08) * 0.05
  return 0.53 + ((t - 0.54) / 0.46) * 0.47
}

function vermilionProgress(u: number) {
  const t = clamp(u, 0, 1)
  if (t < 0.16) return (t / 0.16) * 0.12
  if (t < 0.38) return 0.12 + ((t - 0.16) / 0.22) * 0.22
  if (t < 0.7) return 0.34 + ((t - 0.38) / 0.32) * 0.46
  return 0.8 + ((t - 0.7) / 0.3) * 0.2
}

export function createGesturesEngine({
  visible,
  ink,
}: EngineCanvases): GesturesEngine {
  const visibleCtx = visible.getContext('2d', { alpha: true })
  const inkCtx = ink.getContext('2d', { alpha: true })
  if (!visibleCtx || !inkCtx) {
    throw new Error('TwoGestures requires 2D canvas contexts')
  }

  const liveLayers = [0, 1].map(() => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) {
      throw new Error('TwoGestures requires 2D canvas contexts')
    }
    return { canvas, ctx }
  })
  let paintCtx = inkCtx

  let cssWidth = 1
  let cssHeight = 1
  let dpr = 1
  let pixelWidth = 1
  let pixelHeight = 1
  let fadeTick = 0
  let elapsed = 0
  let brushes: Brush[] = []
  let lastRedFocus: Point = { x: 0, y: 0 }
  let lastRedHeading = -0.4
  let ready = false

  const clearLayer = (
    ctx: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
  ) => {
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.restore()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  const commitLive = (brush: Brush) => {
    const index = brushes.indexOf(brush)
    const layer = liveLayers[index]
    if (!layer) return
    inkCtx.save()
    inkCtx.setTransform(1, 0, 0, 1, 0, 0)
    inkCtx.drawImage(layer.canvas, 0, 0)
    inkCtx.restore()
    inkCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
    clearLayer(layer.ctx, layer.canvas)
  }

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
    pixelWidth = Math.max(1, Math.round(cssWidth * dpr))
    pixelHeight = Math.max(1, Math.round(cssHeight * dpr))
    visible.width = pixelWidth
    visible.height = pixelHeight
    ink.width = pixelWidth
    ink.height = pixelHeight
    visibleCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
    inkCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
    inkCtx.clearRect(0, 0, cssWidth, cssHeight)
    for (const layer of liveLayers) {
      layer.canvas.width = pixelWidth
      layer.canvas.height = pixelHeight
      layer.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      layer.ctx.clearRect(0, 0, cssWidth, cssHeight)
    }
    seedBrushes()
    ready = true
  }

  const brushScale = () =>
    clamp(Math.min(cssWidth, cssHeight) / 720, 0.78, 1.28) * BRUSH_SCALE

  const gestureDuration = (brush: Brush, gesture: GesturePhase) => {
    const wet = brush.kind === 'vermilion'
    const wave = 0.5 + 0.5 * Math.sin(brush.phase * 0.92 + (wet ? 0.2 : 1.4))
    if (gesture === 'touch') return wet ? 0.18 : 0.14
    if (gesture === 'lift') return wet ? 0.38 : 0.28
    if (gesture === 'travel') return (wet ? 1.85 : 2.05) + wave * 0.35
    return (wet ? 2.7 : 2.2) + wave * 0.45
  }

  const planSweep = (brush: Brush) => {
    brush.sweepIndex += 1
    const n =
      brush.sweepIndex * 17.3 +
      (brush.kind === 'charcoal' ? 9.1 : 1.7) +
      elapsed
    const padX = cssWidth * 0.08
    const padY = cssHeight * 0.11
    const jitter = (k: number) => hash(n + k) - 0.5

    if (brush.kind === 'vermilion') {
      const layout = brush.sweepIndex % 4
      const leftToRight = layout === 0 || layout === 3
      const x0 = leftToRight
        ? padX + hash(n + 1) * cssWidth * 0.05
        : cssWidth - padX - hash(n + 1) * cssWidth * 0.05
      const x2 = leftToRight
        ? cssWidth - padX - hash(n + 2) * cssWidth * 0.06
        : padX + hash(n + 2) * cssWidth * 0.06
      const y0 =
        layout === 0
          ? padY + hash(n + 4) * cssHeight * 0.12
          : layout === 1
            ? padY + hash(n + 4) * cssHeight * 0.1
            : layout === 2
              ? cssHeight * 0.7 + hash(n + 4) * cssHeight * 0.08
              : cssHeight * 0.66 + hash(n + 4) * cssHeight * 0.08
      const y2 =
        layout === 0
          ? cssHeight * 0.28 + hash(n + 5) * cssHeight * 0.12
          : layout === 1
            ? cssHeight * 0.68 + hash(n + 5) * cssHeight * 0.1
            : layout === 2
              ? padY + hash(n + 5) * cssHeight * 0.12
              : padY + hash(n + 5) * cssHeight * 0.12
      const bowScale = cssWidth < 560 ? 0.12 : 0.18
      const bow =
        (layout % 2 === 0 ? -1 : 1) * (bowScale + hash(n + 8) * bowScale * 0.4)
      const x1 = clamp(
        (x0 + x2) * 0.5 + jitter(6) * cssWidth * 0.06,
        padX,
        cssWidth - padX,
      )
      const y1 = clamp(
        (y0 + y2) * 0.5 + bow * cssHeight,
        padY,
        cssHeight - padY,
      )
      brush.sweep = { x0, y0, x1, y1, x2, y2, corner: false }
      lastRedFocus = sampleSweep(brush.sweep, 0.5)
      lastRedHeading = Math.atan2(y2 - y0, x2 - x0)
      return
    }

    const cross = lastRedHeading + Math.PI * 0.5
    const reach = Math.min(cssWidth, cssHeight) * (0.5 + hash(n) * 0.1)
    const side = hash(n + 9) > 0.5 ? 1 : -1
    const x0 = clamp(
      lastRedFocus.x - Math.cos(cross) * reach * side,
      padX,
      cssWidth - padX,
    )
    const y0 = clamp(
      lastRedFocus.y - Math.sin(cross) * reach * side,
      padY,
      cssHeight - padY,
    )
    const kink = (hash(n + 10) > 0.5 ? 1 : -1) * (0.16 + hash(n + 11) * 0.12)
    const x1 = clamp(
      lastRedFocus.x + jitter(3) * cssWidth * 0.04 + kink * cssWidth * 0.1,
      padX,
      cssWidth - padX,
    )
    const y1 = clamp(
      lastRedFocus.y + jitter(4) * cssHeight * 0.04 - kink * cssHeight * 0.12,
      padY,
      cssHeight - padY,
    )
    const x2 = clamp(
      lastRedFocus.x + Math.cos(cross) * reach * side,
      padX,
      cssWidth - padX,
    )
    const y2 = clamp(
      lastRedFocus.y + Math.sin(cross) * reach * side,
      padY,
      cssHeight - padY,
    )
    brush.sweep = { x0, y0, x1, y1, x2, y2, corner: true }
  }

  const beginGesture = (brush: Brush, gesture: GesturePhase) => {
    brush.gesture = gesture
    brush.gestureTime = 0
    brush.gestureDuration = gestureDuration(brush, gesture)
    if (gesture === 'touch') {
      commitLive(brush)
      brush.strokeTravel = 0
      brush.ribbonHalf = 0
      brush.hasRibbon = false
      brush.ink = clamp(brush.ink + 0.34, 0.42, 1)
      brush.x = brush.sweep.x0
      brush.y = brush.sweep.y0
      brush.flexHeading = brush.heading
      settleBristles(brush)
    }
    if (gesture === 'travel') {
      brush.contact = 0
      brush.ribbonHalf = 0
      brush.hasRibbon = false
      brush.travelFromX = brush.x
      brush.travelFromY = brush.y
      planSweep(brush)
    }
  }

  const seedBrushes = () => {
    lastRedFocus = { x: cssWidth * 0.52, y: cssHeight * 0.36 }
    lastRedHeading = -0.4
    brushes = [
      makeBrush('vermilion', 0, 0, -0.18),
      makeBrush('charcoal', 0, 0, 1.15),
    ]
    for (const brush of brushes) {
      planSweep(brush)
      brush.x = brush.sweep.x0
      brush.y = brush.sweep.y0
      brush.travelFromX = brush.x
      brush.travelFromY = brush.y
      brush.flexHeading = brush.heading
      settleBristles(brush)
    }
  }

  const cruiseSpeed = (brush: Brush) => {
    const span = Math.min(cssWidth, cssHeight)
    return (brush.kind === 'vermilion' ? 0.78 : 0.68) * span
  }

  const speedNorm = (brush: Brush) =>
    clamp(brush.speed / Math.max(cruiseSpeed(brush), 1), 0, 2.2)

  const gestureWidth = (brush: Brush) => {
    const duration = Math.max(brush.gestureDuration, 0.001)
    const u = clamp(brush.gestureTime / duration, 0, 1)
    if (brush.kind === 'vermilion') {
      if (brush.gesture === 'touch') return 0.03 + 0.08 * brush.contact
      if (brush.gesture === 'lift')
        return 0.012 + 0.05 * brush.contact * brush.contact
      if (brush.gesture !== 'paint') return 1
      const pathU = vermilionProgress(u)
      const attack = pathU < 0.22 ? 0.01 + 0.99 * smoothstep(pathU / 0.22) : 1
      const finish =
        pathU > 0.72 ? 1 - 0.988 * smoothstep((pathU - 0.72) / 0.28) : 1
      const slowPress = 1 / (1 + speedNorm(brush) * 2.1)
      const press = 0.12 + brush.pressure * 0.88
      const loaded = smoothstep((pathU - 0.16) / 0.2)
      const sweepThin =
        smoothstep((pathU - 0.34) / 0.22) *
        (1 - smoothstep((pathU - 0.62) / 0.2))
      const body = lerp(0.96, 0.5, sweepThin) * (0.7 + 0.3 * loaded)
      return (
        attack * finish * body * (0.2 + 0.8 * press) * (0.38 + 0.62 * slowPress)
      )
    }
    if (brush.gesture === 'touch') return 0.02 + 0.08 * brush.contact
    if (brush.gesture === 'lift')
      return 0.012 + 0.1 * brush.contact * brush.contact
    if (brush.gesture !== 'paint') return 0.68 + 0.32 * brush.contact
    const attack = u < 0.4 ? 0.015 + 0.985 * smoothstep(u / 0.4) : 1
    const finish = u > 0.78 ? 1 - 0.97 * smoothstep((u - 0.78) / 0.22) : 1
    return (0.38 + 0.62 * Math.sin(u * Math.PI)) * attack * finish
  }

  const bristleSpread = (brush: Brush) => {
    const wet = brush.kind === 'vermilion'
    const rest = (wet ? 39.6 : 25.4) * brushScale()
    const duration = Math.max(brush.gestureDuration, 0.001)
    const u = clamp(brush.gestureTime / duration, 0, 1)
    const finishing =
      wet &&
      ((brush.gesture === 'paint' && vermilionProgress(u) > 0.68) ||
        brush.gesture === 'lift')
    const slow = finishing
      ? 0.18
      : 1 / (1 + speedNorm(brush) * (wet ? 1.85 : 0.78))
    const press = 0.38 + brush.pressure * 0.62
    const contact = brush.contact * brush.contact * (3 - 2 * brush.contact)
    const travelGate =
      brush.kind === 'vermilion'
        ? 0.01 + 0.99 * smoothstep(brush.strokeTravel / (156 * brushScale()))
        : 0.012 + 0.988 * smoothstep(brush.strokeTravel / (118 * brushScale()))
    const cornerCalm = brush.kind === 'charcoal' && u > 0.4 && u < 0.6 ? 0.7 : 1
    const spread =
      rest *
      press *
      (0.08 + 0.92 * contact) *
      (0.32 + 0.68 * slow) *
      gestureWidth(brush) *
      travelGate *
      cornerCalm
    const cap = (wet ? 37.4 : 23.6) * brushScale()
    return Math.min(spread, cap)
  }

  const tipTarget = (brush: Brush, bristle: Bristle) => {
    const nx = Math.cos(brush.flexHeading)
    const ny = Math.sin(brush.flexHeading)
    const tx = -ny
    const ty = nx
    const spread = bristleSpread(brush)
    const duration = Math.max(brush.gestureDuration, 0.001)
    const u = clamp(brush.gestureTime / duration, 0, 1)
    const pathU =
      brush.kind === 'vermilion' ? vermilionProgress(u) : charcoalProgress(u)
    const endCalm =
      brush.gesture === 'lift'
        ? 0.12
        : brush.gesture === 'paint'
          ? smoothstep(pathU / 0.14) *
            (1 - 0.82 * smoothstep((pathU - 0.74) / 0.26))
          : 0.2
    const trail =
      (brush.kind === 'vermilion' ? 8.4 : 4.8) *
      bristle.length *
      brushScale() *
      (0.32 + speedNorm(brush) * 1.15) *
      (0.28 + 0.72 * endCalm)
    const flex =
      Math.sin(elapsed * 3.1 + bristle.seed * 11) *
      (brush.kind === 'vermilion' ? 0.16 : 0.1) *
      brush.contact
    return {
      x: brush.x + tx * (bristle.across * spread + flex) - nx * trail,
      y: brush.y + ty * (bristle.across * spread + flex) - ny * trail,
    }
  }

  const settleBristles = (brush: Brush) => {
    for (const bristle of brush.bristles) {
      const target = tipTarget(brush, bristle)
      bristle.x = target.x
      bristle.y = target.y
      bristle.px = target.x
      bristle.py = target.y
      bristle.vx = 0
      bristle.vy = 0
    }
  }

  const fadeInk = () => {
    fadeTick += 1
    if (fadeTick % FADE_EVERY === 0) {
      inkCtx.save()
      inkCtx.setTransform(1, 0, 0, 1, 0, 0)
      inkCtx.globalCompositeOperation = 'destination-out'
      inkCtx.fillStyle = `rgba(0, 0, 0, ${FADE_ALPHA})`
      inkCtx.fillRect(0, 0, pixelWidth, pixelHeight)
      inkCtx.restore()
      inkCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    if (fadeTick % GHOST_SCRUB_EVERY === 0) scrubGhosts()
  }

  const scrubGhosts = () => {
    const image = inkCtx.getImageData(0, 0, pixelWidth, pixelHeight)
    const data = image.data
    for (let i = 3; i < data.length; i += 4) {
      const alpha = data[i]
      if (alpha > 0 && alpha < GHOST_ALPHA_CUTOFF) data[i] = 0
    }
    inkCtx.putImageData(image, 0, 0)
  }

  const updateGesture = (brush: Brush, dt: number) => {
    brush.gestureTime += dt
    const t = brush.gestureTime / Math.max(brush.gestureDuration, 0.001)

    if (brush.gesture === 'travel') {
      brush.contact = 0
      brush.ink = clamp(brush.ink + dt * 0.34, 0, 1)
      if (brush.gestureTime >= brush.gestureDuration)
        beginGesture(brush, 'touch')
      return
    }

    if (brush.gesture === 'touch') {
      brush.contact = smoothstep(t)
      brush.strokeTravel += brush.speed * dt
      if (brush.gestureTime >= brush.gestureDuration)
        beginGesture(brush, 'paint')
      return
    }

    if (brush.gesture === 'paint') {
      brush.contact = 1
      brush.strokeTravel += brush.speed * dt
      if (brush.gestureTime >= brush.gestureDuration || brush.ink < 0.16) {
        beginGesture(brush, 'lift')
      }
      return
    }

    brush.contact = 1 - smoothstep(t)
    if (brush.gestureTime >= brush.gestureDuration)
      beginGesture(brush, 'travel')
  }

  const steerBrush = (brush: Brush, dt: number) => {
    brush.phase += dt * (brush.kind === 'vermilion' ? 0.62 : 0.4)
    const prevX = brush.x
    const prevY = brush.y
    const duration = Math.max(brush.gestureDuration, 0.001)
    const u = clamp(brush.gestureTime / duration, 0, 1)
    brush.tilt =
      brush.kind === 'vermilion'
        ? 0.18 + 0.82 * (0.5 + 0.5 * Math.sin(brush.phase * 1.7 + 0.4))
        : 0.22 + 0.7 * (0.5 + 0.5 * Math.sin(brush.phase * 1.25 + 2.1))

    if (brush.gesture === 'travel') {
      const t = smoothstep(u)
      brush.x = lerp(brush.travelFromX, brush.sweep.x0, t)
      brush.y = lerp(brush.travelFromY, brush.sweep.y0, t)
    } else if (brush.gesture === 'touch') {
      const point = sampleSweep(brush.sweep, u * 0.035)
      brush.x = point.x
      brush.y = point.y
    } else if (brush.gesture === 'lift') {
      const point = sampleSweep(brush.sweep, 0.985 + u * 0.015)
      brush.x = point.x
      brush.y = point.y
    } else {
      const pathT =
        brush.kind === 'charcoal' ? charcoalProgress(u) : vermilionProgress(u)
      const point = sampleSweep(brush.sweep, pathT)
      const ahead = sampleSweep(brush.sweep, Math.min(1, pathT + 0.02))
      const tx = ahead.x - point.x
      const ty = ahead.y - point.y
      const len = Math.max(Math.hypot(tx, ty), 0.001)
      const edgeCalm =
        smoothstep(pathT / 0.12) * (1 - smoothstep((pathT - 0.84) / 0.16))
      const wobble =
        Math.sin(elapsed * 2.4 + brush.phase) *
        (brush.kind === 'vermilion' ? 3.2 : 1.8) *
        brushScale() *
        edgeCalm
      brush.x = point.x + (-ty / len) * wobble
      brush.y = point.y + (tx / len) * wobble
    }

    const pad = 8 * brushScale()
    brush.x = clamp(brush.x, pad, cssWidth - pad)
    brush.y = clamp(brush.y, pad, cssHeight - pad)

    brush.vx = (brush.x - prevX) / Math.max(dt, 0.008)
    brush.vy = (brush.y - prevY) / Math.max(dt, 0.008)
    brush.speed = Math.hypot(brush.vx, brush.vy)
    if (brush.speed > 0.4) {
      brush.heading = Math.atan2(brush.vy, brush.vx)
    }

    updateGesture(brush, dt)

    const follow =
      brush.kind === 'vermilion'
        ? 1 - Math.exp(-dt * (1.55 + speedNorm(brush) * 0.36))
        : 1 - Math.exp(-dt * (8.2 + speedNorm(brush) * 0.7))
    brush.flexHeading += wrapAngle(brush.heading - brush.flexHeading) * follow

    const wrist =
      brush.kind === 'vermilion'
        ? 0.42 + Math.sin(brush.phase * 1.15) * 0.34 + (1 - brush.tilt) * 0.18
        : 0.38 + Math.sin(brush.phase) * 0.18 + (1 - brush.tilt) * 0.12
    const slowPress = 1 / (1 + speedNorm(brush) * 0.92)
    const turnPress = clamp(
      Math.abs(wrapAngle(brush.heading - brush.flexHeading)) * 0.95,
      0,
      0.48,
    )
    const pace =
      brush.gesture === 'paint'
        ? Math.sin(clamp(brush.gestureTime / duration, 0, 1) * Math.PI)
        : 0
    const swell =
      brush.kind === 'vermilion' ? 0.62 + pace * 0.5 : 0.86 + pace * 0.22
    const pathU =
      brush.kind === 'vermilion'
        ? vermilionProgress(clamp(brush.gestureTime / duration, 0, 1))
        : charcoalProgress(clamp(brush.gestureTime / duration, 0, 1))
    const endEase =
      brush.gesture === 'lift'
        ? 0.18
        : brush.gesture === 'paint'
          ? smoothstep(pathU / 0.16) *
            (1 - 0.78 * smoothstep((pathU - 0.72) / 0.28))
          : 0.35
    brush.pressure = clamp(
      (brush.contact * (0.1 + 0.9 * wrist) * (0.22 + 0.78 * slowPress) * swell +
        turnPress * brush.contact) *
        endEase,
      0,
      1,
    )

    const deplete =
      (brush.kind === 'vermilion' ? 0.018 : 0.048) *
      brush.contact *
      (0.55 + brush.pressure * 0.45)
    brush.ink = clamp(brush.ink - deplete * dt, 0.1, 1)
  }

  const stepBristles = (brush: Brush, dt: number) => {
    const wet = brush.kind === 'vermilion'
    const baseStiffness = wet ? 78 : 124
    const damping = wet ? 13 : 18
    const friction = wet ? 0.14 : 0.28
    const turnLag = Math.abs(wrapAngle(brush.heading - brush.flexHeading))

    for (const bristle of brush.bristles) {
      bristle.px = bristle.x
      bristle.py = bristle.y
      const target = tipTarget(brush, bristle)
      const outer = Math.abs(bristle.across)
      const stiffness =
        baseStiffness * (1 - outer * 0.28) * (1 - turnLag * 0.35)
      const ax = (target.x - bristle.x) * stiffness - bristle.vx * damping
      const ay = (target.y - bristle.y) * stiffness - bristle.vy * damping
      bristle.vx = (bristle.vx + ax * dt) * (1 - friction * dt * 6)
      bristle.vy = (bristle.vy + ay * dt) * (1 - friction * dt * 6)
      bristle.x += bristle.vx * dt
      bristle.y += bristle.vy * dt

      const load = brush.ink * (0.7 + brush.pressure * 0.3) * brush.contact
      const drain = wet ? 0.045 : 0.14
      bristle.ink = clamp(
        bristle.ink - drain * dt * (0.35 + speedNorm(brush) * 0.5) + 0.16 * dt,
        0.08,
        Math.max(0.1, load),
      )
    }
  }

  const strokeCenter = (brush: Brush): Point => {
    let x = 0
    let y = 0
    for (const bristle of brush.bristles) {
      x += bristle.x
      y += bristle.y
    }
    const count = brush.bristles.length
    return { x: x / count, y: y / count }
  }

  const strokeEdges = (brush: Brush) => {
    const center = strokeCenter(brush)
    const tx = -Math.sin(brush.flexHeading)
    const ty = Math.cos(brush.flexHeading)
    let minAcross = 0
    let maxAcross = 0
    for (const bristle of brush.bristles) {
      const across = (bristle.x - center.x) * tx + (bristle.y - center.y) * ty
      minAcross = Math.min(minAcross, across)
      maxAcross = Math.max(maxAcross, across)
    }
    const measured = Math.max(-minAcross, maxAcross)
    const pace = speedNorm(brush)
    const fastBlend =
      brush.kind === 'vermilion'
        ? smoothstep((pace - 0.62) / 0.55)
        : smoothstep((pace - 0.58) / 0.5)
    const spread = bristleSpread(brush)
    const inset =
      brush.kind === 'vermilion'
        ? lerp(1, 0.58, fastBlend)
        : lerp(0.82, 0.7, fastBlend)
    const target = Math.max(
      spread * inset,
      Math.min(measured, spread * 1.05) * 0.22,
    )
    const follow = brush.hasRibbon ? 0.12 : 1
    const desired = lerp(brush.ribbonHalf, target, follow)
    const opening =
      brush.strokeTravel <
      (brush.kind === 'vermilion' ? 148 : 110) * brushScale()
    const maxGrow =
      (brush.kind === 'vermilion'
        ? opening
          ? 0.26
          : 0.62
        : opening
          ? 0.16
          : 0.58) * brushScale()
    const maxShrink = (brush.kind === 'vermilion' ? 0.48 : 0.42) * brushScale()
    brush.ribbonHalf = brush.hasRibbon
      ? clamp(desired, brush.ribbonHalf - maxShrink, brush.ribbonHalf + maxGrow)
      : desired
    const half = Math.max(brush.ribbonHalf, 0.35 * brushScale())
    return {
      left: { x: center.x + tx * half, y: center.y + ty * half },
      right: { x: center.x - tx * half, y: center.y - ty * half },
      center,
    }
  }

  const fillRibbon = (
    brush: Brush,
    left: Point,
    right: Point,
    rgb: [number, number, number],
  ) => {
    const wet = brush.kind === 'vermilion'
    const slow = 1 / (1 + speedNorm(brush))
    const load = brush.ink * brush.contact * (0.72 + brush.pressure * 0.28)
    const fast = speedNorm(brush) > (wet ? 0.82 : 0.7)
    const alpha = wet
      ? Math.min(
          1,
          (fast ? 0.9 : 0.99) *
            Math.max(load, fast ? 0.84 : 0.95) *
            (0.97 + brush.pressure * 0.03),
        )
      : Math.min(0.96, (0.84 + 0.12 * slow) * Math.max(load, 0.64))
    paintCtx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
    paintCtx.beginPath()
    paintCtx.moveTo(brush.prevLeft.x, brush.prevLeft.y)
    paintCtx.lineTo(left.x, left.y)
    paintCtx.lineTo(right.x, right.y)
    paintCtx.lineTo(brush.prevRight.x, brush.prevRight.y)
    paintCtx.closePath()
    paintCtx.fill()

    const center = {
      x: (left.x + right.x) * 0.5,
      y: (left.y + right.y) * 0.5,
    }
    const span = Math.hypot(right.x - left.x, right.y - left.y)
    paintCtx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${wet ? alpha : alpha * 0.88})`
    paintCtx.lineCap = 'butt'
    paintCtx.lineJoin = 'round'
    paintCtx.lineWidth = Math.max(
      1.05,
      span * (wet ? (fast ? 0.38 : 0.52) : 0.58),
    )
    paintCtx.beginPath()
    paintCtx.moveTo(brush.prevCenter.x, brush.prevCenter.y)
    paintCtx.lineTo(center.x, center.y)
    paintCtx.stroke()

    if (
      wet &&
      (brush.gesture === 'paint' || brush.gesture === 'lift') &&
      brush.strokeTravel > 28 * brushScale() &&
      span > 2.1 * brushScale()
    ) {
      const tx = (right.x - left.x) / Math.max(span, 0.001)
      const ty = (right.y - left.y) / Math.max(span, 0.001)
      const prevSpan = Math.hypot(
        brush.prevRight.x - brush.prevLeft.x,
        brush.prevRight.y - brush.prevLeft.y,
      )
      const ptx =
        (brush.prevRight.x - brush.prevLeft.x) / Math.max(prevSpan, 0.001)
      const pty =
        (brush.prevRight.y - brush.prevLeft.y) / Math.max(prevSpan, 0.001)
      const count = fast ? 16 : 10
      paintCtx.lineCap = 'butt'
      paintCtx.lineJoin = 'round'
      for (let i = 0; i < count; i += 1) {
        const across = (i / (count - 1) - 0.5) * 1.86
        const seed = hash(i * 17.3 + brush.sweepIndex * 3.1)
        if (fast && Math.abs(across) > 0.12 && seed < 0.18) continue
        if (!fast && Math.abs(across) < 0.22) continue
        const gap = hash(
          i * 9.7 +
            Math.floor(center.x * 0.14) * 1.3 +
            Math.floor(center.y * 0.14),
        )
        if (gap < (fast ? 0.06 : 0.22)) continue
        const filamentAlpha =
          (fast ? 0.96 : 0.56) * brush.ink * (0.7 + brush.pressure * 0.3)
        const shade = fast ? 0.64 : 0.78
        paintCtx.strokeStyle = `rgba(${Math.round(rgb[0] * shade)}, ${Math.round(rgb[1] * shade)}, ${Math.round(rgb[2] * shade)}, ${filamentAlpha})`
        paintCtx.lineWidth =
          (fast ? 0.78 : 1.08) * brushScale() * (0.7 + seed * 0.5)
        paintCtx.beginPath()
        paintCtx.moveTo(
          brush.prevCenter.x + ptx * across * prevSpan * 0.48,
          brush.prevCenter.y + pty * across * prevSpan * 0.48,
        )
        paintCtx.lineTo(
          center.x + tx * across * span * 0.48,
          center.y + ty * across * span * 0.48,
        )
        paintCtx.stroke()
      }
    }

    brush.prevCenter = center
  }

  const stampBristles = (brush: Brush, rgb: [number, number, number]) => {
    const wet = brush.kind === 'vermilion'
    const slow = speedNorm(brush) < (wet ? 0.72 : 0.58)
    paintCtx.lineCap = 'butt'
    paintCtx.lineJoin = 'round'

    for (const bristle of brush.bristles) {
      const outer = Math.abs(bristle.across)
      const tipBias = 1 - outer * (1 - brush.contact) * 0.92
      const localContact = brush.contact * clamp(tipBias, 0, 1)
      if (localContact < 0.04) continue
      const fast = speedNorm(brush) > (wet ? 0.82 : 0.78)
      if (
        wet &&
        fast &&
        outer > 0.08 &&
        hash(bristle.seed * 19 + Math.floor(bristle.x * 0.18)) < 0.28
      ) {
        continue
      }
      if (
        !wet &&
        outer > 0.58 &&
        hash(bristle.seed * 23 + Math.floor(bristle.x * 0.22)) < 0.46
      ) {
        continue
      }

      if (brush.strokeTravel < (wet ? 52 : 42) * brushScale()) continue
      if (brush.gesture === 'lift' && brush.contact < 0.55) continue
      const reach = Math.hypot(bristle.x - brush.x, bristle.y - brush.y)
      if (reach > bristleSpread(brush) * 1.08 + 3.5 * brushScale()) continue
      const acrossNow =
        (bristle.x - brush.x) * -Math.sin(brush.flexHeading) +
        (bristle.y - brush.y) * Math.cos(brush.flexHeading)
      if (Math.abs(acrossNow) > brush.ribbonHalf * 1.12 + 1.4 * brushScale())
        continue
      const dx = bristle.x - bristle.px
      const dy = bristle.y - bristle.py
      const dist = Math.hypot(dx, dy)
      if (dist < 0.18 || dist > 10 * brushScale()) continue
      const paper = hash(
        bristle.seed * 37 +
          Math.floor(bristle.x * 0.35) * 0.17 +
          Math.floor(bristle.y * 0.35),
      )
      const dry =
        bristle.ink < (wet ? 0.2 : 0.4) ||
        brush.ink < (wet ? 0.16 : 0.34) ||
        (!wet &&
          (paper < 0.18 ||
            (outer > 0.62 && paper < 0.64) ||
            (speedNorm(brush) > 0.96 && paper < 0.48))) ||
        (wet && outer > 0.72 && paper < 0.22) ||
        (wet && fast && outer > 0.42 && paper < 0.34)

      if (dry) {
        stampDry(bristle, rgb, wet, localContact, brush.gesture === 'lift')
        continue
      }

      const speedThin = 1 / (1 + speedNorm(brush) * 1.15)
      const core = 1 - outer * (wet ? 0.28 : 0.36)
      const streak = wet ? 0.7 + bristle.seed * 0.3 : 1
      const alpha =
        (wet ? (fast ? 0.96 : 0.7) : 0.9) *
        bristle.ink *
        localContact *
        core *
        streak *
        (0.62 + brush.pressure * 0.38) *
        (0.86 + speedThin * 0.14)
      paintCtx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
      const tipScale =
        brush.gesture === 'lift' || brush.gesture === 'touch'
          ? 0.22 + 0.78 * localContact * localContact
          : 1
      paintCtx.lineWidth =
        (wet ? 2.85 : 2.35) *
        (0.48 + brush.pressure * 0.72) *
        bristle.length *
        brushScale() *
        (0.38 + speedThin * 0.62) *
        (0.2 + localContact * 0.8) *
        (wet && fast ? 0.72 : 1) *
        tipScale
      paintCtx.beginPath()
      paintCtx.moveTo(bristle.px, bristle.py)
      paintCtx.lineTo(bristle.x, bristle.y)
      paintCtx.stroke()

      if (wet && slow && dist < 2.1 && brush.pressure > 0.38) {
        paintCtx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${0.1 + bristle.ink * 0.1})`
        paintCtx.beginPath()
        paintCtx.ellipse(
          bristle.x,
          bristle.y,
          (2.1 + brush.pressure * 1.25) * brushScale(),
          (1.35 + brush.pressure * 0.55) * brushScale(),
          brush.flexHeading,
          0,
          Math.PI * 2,
        )
        paintCtx.fill()
      }
    }
  }

  const stampDry = (
    bristle: Bristle,
    rgb: [number, number, number],
    wet: boolean,
    contact: number,
    lifting: boolean,
  ) => {
    if (lifting && contact < 0.62) return
    const travel = Math.hypot(bristle.x - bristle.px, bristle.y - bristle.py)
    if (travel < 0.22) return
    const dx = bristle.x - bristle.px
    const dy = bristle.y - bristle.py
    const dist = Math.max(Math.hypot(dx, dy), 0.5)
    const steps = Math.max(2, Math.ceil(dist / 1.2))
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps
      const grain = hash(
        bristle.seed * 40 +
          Math.floor((bristle.px + dx * t) * 0.8) * 1.7 +
          Math.floor((bristle.py + dy * t) * 0.8) * 2.3,
      )
      if (grain < (wet ? 0.38 : 0.3)) continue
      const x = bristle.px + dx * t
      const y = bristle.py + dy * t
      const alpha =
        (wet ? 0.16 + bristle.ink * 0.28 : 0.42 + bristle.ink * 0.46) *
        (0.4 + grain * 0.6) *
        contact
      paintCtx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
      const size =
        (wet ? 0.38 + grain * 0.7 : 0.4 + grain * 0.7) *
        brushScale() *
        (0.4 + contact * 0.6)
      paintCtx.fillRect(x, y, size, size * (0.5 + grain * 0.55))
    }
  }

  const stampBrush = (brush: Brush) => {
    if (brush.contact < 0.08) {
      brush.hasRibbon = false
      return
    }
    if (
      brush.strokeTravel <
      (brush.kind === 'charcoal' ? 12 : 10) * brushScale()
    ) {
      return
    }

    const rgb = brush.kind === 'vermilion' ? VERMILION_RGB : CHARCOAL_RGB
    const edges = strokeEdges(brush)
    if (!brush.hasRibbon) {
      brush.prevLeft = {
        x: edges.center.x,
        y: edges.center.y,
      }
      brush.prevRight = {
        x: edges.center.x,
        y: edges.center.y,
      }
      brush.prevCenter = {
        x: edges.center.x,
        y: edges.center.y,
      }
      brush.hasRibbon = true
    }

    fillRibbon(brush, edges.left, edges.right, rgb)
    if (brush.gesture === 'paint') stampBristles(brush, rgb)
    brush.prevLeft = edges.left
    brush.prevRight = edges.right
  }

  const composite = () => {
    visibleCtx.save()
    visibleCtx.setTransform(1, 0, 0, 1, 0, 0)
    visibleCtx.clearRect(0, 0, pixelWidth, pixelHeight)
    visibleCtx.drawImage(ink, 0, 0)
    for (const layer of liveLayers) {
      visibleCtx.drawImage(layer.canvas, 0, 0)
    }
    visibleCtx.restore()
  }

  const drawStaticRibbon = (
    maxWidth: number,
    points: Array<[number, number]>,
    dry: boolean,
  ) => {
    if (points.length < 2) return
    const left: Point[] = []
    const right: Point[] = []
    for (let i = 0; i < points.length; i += 1) {
      const prev = points[Math.max(0, i - 1)]
      const next = points[Math.min(points.length - 1, i + 1)]
      const dx = next[0] - prev[0]
      const dy = next[1] - prev[1]
      const len = Math.max(Math.hypot(dx, dy), 0.001)
      const tx = -dy / len
      const ty = dx / len
      const t = i / (points.length - 1)
      const envelope = Math.sin(Math.PI * t) ** (dry ? 0.92 : 1.02)
      const pressureWave = dry
        ? 0.62 + 0.28 * Math.sin(t * Math.PI * 1.35 + 0.2)
        : 0.34 +
          0.66 * Math.sin(Math.PI * Math.min(1, t / 0.58)) ** 0.9 -
          0.28 *
            smoothstep((t - 0.4) / 0.12) *
            (1 - smoothstep((t - 0.68) / 0.14))
      const width =
        maxWidth * (0.004 + 0.996 * envelope) * Math.max(0.04, pressureWave)
      left.push({
        x: points[i][0] + tx * width * 0.5,
        y: points[i][1] + ty * width * 0.5,
      })
      right.push({
        x: points[i][0] - tx * width * 0.5,
        y: points[i][1] - ty * width * 0.5,
      })
    }

    inkCtx.fillStyle = dry
      ? 'rgba(37, 35, 33, 0.62)'
      : 'rgba(197, 46, 40, 0.96)'
    inkCtx.beginPath()
    inkCtx.moveTo(left[0].x, left[0].y)
    for (let i = 1; i < left.length; i += 1) inkCtx.lineTo(left[i].x, left[i].y)
    for (let i = right.length - 1; i >= 0; i -= 1) {
      inkCtx.lineTo(right[i].x, right[i].y)
    }
    inkCtx.closePath()
    inkCtx.fill()

    inkCtx.lineCap = 'butt'
    inkCtx.lineJoin = 'round'
    const filaments = dry ? 18 : 26
    for (let f = 0; f < filaments; f += 1) {
      const across = (f / (filaments - 1) - 0.5) * 1.85
      inkCtx.strokeStyle = dry
        ? 'rgba(37, 35, 33, 0.96)'
        : 'rgba(168, 32, 28, 0.92)'
      inkCtx.lineWidth = dry ? 1.15 : 1.2
      inkCtx.beginPath()
      let drawing = false
      for (let i = 0; i < points.length; i += 1) {
        const t = i / (points.length - 1)
        const envelope = Math.sin(Math.PI * t) ** 0.68
        const x = lerp(left[i].x, right[i].x, 0.5 + across * 0.4 * envelope)
        const y = lerp(left[i].y, right[i].y, 0.5 + across * 0.4 * envelope)
        const gap =
          envelope < 0.14 ||
          (dry
            ? hash(f * 9.1 + i * 1.7) < 0.36
            : hash(f * 6.4 + i * 2.1) < (Math.abs(across) > 0.22 ? 0.18 : 0.06))
        if (gap) {
          if (drawing) inkCtx.stroke()
          inkCtx.beginPath()
          drawing = false
          continue
        }
        if (!drawing) {
          inkCtx.moveTo(x, y)
          drawing = true
        } else {
          inkCtx.lineTo(x, y)
        }
      }
      if (drawing) inkCtx.stroke()
    }

    for (let i = 0; i < points.length; i += 1) {
      const t = i / (points.length - 1)
      const envelope = Math.sin(Math.PI * t)
      if (envelope < 0.08) continue
      const grains = dry ? 11 : 5
      for (let g = 0; g < grains; g += 1) {
        const grain = hash(i * 13.7 + g * 4.2 + (dry ? 2.4 : 0.8))
        if (grain < (dry ? 0.18 : 0.28)) continue
        const across = (hash(i * 3.1 + g * 8.8) - 0.5) * (dry ? 1.2 : 0.94)
        const x = lerp(left[i].x, right[i].x, 0.5 + across * 0.5)
        const y = lerp(left[i].y, right[i].y, 0.5 + across * 0.5)
        const size = (dry ? 0.85 : 0.55) + grain * (dry ? 1.35 : 0.85)
        inkCtx.fillStyle = dry
          ? `rgba(37, 35, 33, ${0.28 + grain * 0.42})`
          : `rgba(197, 46, 40, ${0.18 + grain * 0.24})`
        inkCtx.fillRect(x, y, size, size * (0.55 + grain * 0.5))
      }
    }
  }

  return {
    resize(cssW, cssH, nextDpr) {
      applySize(cssW, cssH, nextDpr)
    },
    frame(dt) {
      if (!ready) return
      const step = clamp(dt, 0.008, 0.033)
      elapsed += step
      fadeInk()
      for (let index = 0; index < brushes.length; index += 1) {
        const brush = brushes[index]
        const layer = liveLayers[index]
        if (!brush || !layer) continue
        paintCtx = layer.ctx
        steerBrush(brush, step)
        stepBristles(brush, step)
        stampBrush(brush)
      }
      paintCtx = inkCtx
      composite()
    },
    drawStatic() {
      if (!ready) return
      inkCtx.clearRect(0, 0, cssWidth, cssHeight)
      for (const layer of liveLayers) {
        clearLayer(layer.ctx, layer.canvas)
      }
      for (const brush of brushes) {
        brush.hasRibbon = false
        brush.contact = 0
      }
      paintCtx = inkCtx
      const w = cssWidth
      const h = cssHeight
      const sweepPoints = (
        samples: Array<[number, number]>,
        steps: number,
        smooth: boolean,
      ) => {
        const points: Array<[number, number]> = []
        for (let i = 0; i <= steps; i += 1) {
          const t = i / steps
          const scaled = t * (samples.length - 1)
          const index = Math.min(samples.length - 2, Math.floor(scaled))
          const local = scaled - index
          if (!smooth) {
            const a = samples[index]
            const b = samples[index + 1]
            points.push([
              lerp(a[0], b[0], local) * w,
              lerp(a[1], b[1], local) * h,
            ])
            continue
          }
          const p0 = samples[Math.max(0, index - 1)]
          const p1 = samples[index]
          const p2 = samples[index + 1]
          const p3 = samples[Math.min(samples.length - 1, index + 2)]
          const local2 = local * local
          const local3 = local2 * local
          const x =
            0.5 *
            (2 * p1[0] +
              (-p0[0] + p2[0]) * local +
              (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * local2 +
              (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * local3)
          const y =
            0.5 *
            (2 * p1[1] +
              (-p0[1] + p2[1]) * local +
              (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * local2 +
              (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * local3)
          points.push([x * w, y * h])
        }
        return points
      }
      drawStaticRibbon(
        58 * brushScale(),
        sweepPoints(
          [
            [0.06, 0.7],
            [0.2, 0.58],
            [0.36, 0.47],
            [0.52, 0.38],
            [0.68, 0.3],
            [0.82, 0.24],
            [0.94, 0.2],
          ],
          64,
          true,
        ),
        false,
      )
      drawStaticRibbon(
        28.6 * brushScale(),
        sweepPoints(
          [
            [0.84, 0.1],
            [0.73, 0.22],
            [0.63, 0.33],
            [0.55, 0.42],
            [0.44, 0.5],
            [0.33, 0.68],
            [0.2, 0.9],
          ],
          72,
          false,
        ),
        true,
      )
      composite()
    },
    destroy() {
      ready = false
      brushes = []
      for (const layer of liveLayers) {
        clearLayer(layer.ctx, layer.canvas)
      }
    },
  }
}
