/** Autonomous two-brush ink simulation. No pointer input. Brushes stay invisible. */

const VERMILION = '#C52E28'
const CHARCOAL = '#252321'

const BRISTLE_COUNT = 40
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
  amp: number
  waves: number
  phase: number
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
  strokeStarted: boolean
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
    const jitter = (hash(i * 7.3 + (kind === 'charcoal' ? 2 : 0)) - 0.5) * 0.06
    bristles.push({
      across: clamp((t - 0.5) * 2 + jitter, -1, 1),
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
    strokeStarted: false,
    bristles: makeBristles(kind),
    sweep: { x0: 0, y0: 0, x1: 0, y1: 0, amp: 0, waves: 2, phase: 0 },
    travelFromX: 0,
    travelFromY: 0,
    sweepIndex: kind === 'vermilion' ? 0 : 3,
  }
}

function sampleSweep(sweep: Sweep, t: number): Point {
  const u = clamp(t, 0, 1)
  const dx = sweep.x1 - sweep.x0
  const dy = sweep.y1 - sweep.y0
  const len = Math.max(Math.hypot(dx, dy), 0.001)
  const px = -dy / len
  const py = dx / len
  const envelope = Math.sin(Math.PI * u)
  const primary = Math.sin(sweep.waves * Math.PI * u + sweep.phase)
  const secondary = 0.18 * Math.sin((sweep.waves + 1) * Math.PI * u)
  const offset = sweep.amp * (primary + secondary) * (0.42 + 0.58 * envelope)
  return {
    x: lerp(sweep.x0, sweep.x1, u) + px * offset,
    y: lerp(sweep.y0, sweep.y1, u) + py * offset,
  }
}

function inwardSign(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  cssWidth: number,
  cssHeight: number,
) {
  const dx = x1 - x0
  const dy = y1 - y0
  const len = Math.max(Math.hypot(dx, dy), 0.001)
  const px = -dy / len
  const py = dx / len
  const midX = (x0 + x1) * 0.5
  const midY = (y0 + y1) * 0.5
  const inward = px * (cssWidth * 0.5 - midX) + py * (cssHeight * 0.5 - midY)
  return inward >= 0 ? 1 : -1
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
    const span = Math.min(cssWidth, cssHeight)

    if (brush.kind === 'vermilion') {
      const layout = brush.sweepIndex % 4
      const leftToRight = layout === 0 || layout === 3
      const x0 = leftToRight
        ? padX + hash(n + 1) * cssWidth * 0.05
        : cssWidth - padX - hash(n + 1) * cssWidth * 0.05
      const x1 = leftToRight
        ? cssWidth - padX - hash(n + 2) * cssWidth * 0.06
        : padX + hash(n + 2) * cssWidth * 0.06
      const y0 =
        layout === 0
          ? cssHeight * 0.62 + hash(n + 4) * cssHeight * 0.12
          : layout === 1
            ? padY + hash(n + 4) * cssHeight * 0.12
            : layout === 2
              ? cssHeight * 0.7 + hash(n + 4) * cssHeight * 0.08
              : cssHeight * 0.28 + hash(n + 4) * cssHeight * 0.1
      const y1 =
        layout === 0
          ? cssHeight * 0.24 + hash(n + 5) * cssHeight * 0.1
          : layout === 1
            ? cssHeight * 0.7 + hash(n + 5) * cssHeight * 0.1
            : layout === 2
              ? padY + hash(n + 5) * cssHeight * 0.12
              : cssHeight * 0.58 + hash(n + 5) * cssHeight * 0.1
      const waves = 2
      const amp =
        inwardSign(x0, y0, x1, y1, cssWidth, cssHeight) *
        span *
        (0.27 + hash(n + 9) * 0.07) *
        (cssWidth < 560 ? 0.86 : 1)
      brush.sweep = {
        x0,
        y0,
        x1,
        y1,
        amp,
        waves,
        phase: hash(n + 12) * 0.35,
      }
      lastRedFocus = sampleSweep(brush.sweep, 0.5)
      lastRedHeading = Math.atan2(y1 - y0, x1 - x0)
      return
    }

    const cross = lastRedHeading + Math.PI * 0.5
    const reach = span * (0.48 + hash(n) * 0.1)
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
    const x1 = clamp(
      lastRedFocus.x + Math.cos(cross) * reach * side,
      padX,
      cssWidth - padX,
    )
    const y1 = clamp(
      lastRedFocus.y + Math.sin(cross) * reach * side,
      padY,
      cssHeight - padY,
    )
    const waves = 2
    const amp =
      inwardSign(x0, y0, x1, y1, cssWidth, cssHeight) *
      span *
      (0.18 + hash(n + 11) * 0.06)
    brush.sweep = {
      x0,
      y0,
      x1,
      y1,
      amp,
      waves,
      phase: 0.18 + hash(n + 12) * 0.28,
    }
  }

  const beginGesture = (brush: Brush, gesture: GesturePhase) => {
    brush.gesture = gesture
    brush.gestureTime = 0
    brush.gestureDuration = gestureDuration(brush, gesture)
    if (gesture === 'touch') {
      commitLive(brush)
      brush.strokeTravel = 0
      brush.strokeStarted = false
      brush.ink = clamp(brush.ink + 0.34, 0.42, 1)
      const start = sampleSweep(brush.sweep, 0)
      brush.x = start.x
      brush.y = start.y
      brush.flexHeading = brush.heading
      settleBristles(brush)
    }
    if (gesture === 'paint') {
      const from = sampleSweep(brush.sweep, 0.02)
      const to = sampleSweep(brush.sweep, 0.07)
      brush.heading = Math.atan2(to.y - from.y, to.x - from.x)
      brush.flexHeading = brush.heading
      brush.strokeTravel = 0
      brush.strokeStarted = false
      settleBristles(brush)
    }
    if (gesture === 'travel') {
      brush.contact = 0
      brush.strokeStarted = false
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
      const start = sampleSweep(brush.sweep, 0)
      brush.x = start.x
      brush.y = start.y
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
      if (brush.gesture === 'touch') return 0.08 + 0.12 * brush.contact
      if (brush.gesture === 'lift') return 0.78 + 0.16 * brush.contact
      if (brush.gesture !== 'paint') return 1
      const pathU = vermilionProgress(u)
      const attack = pathU < 0.08 ? 0.82 + 0.18 * smoothstep(pathU / 0.08) : 1
      const finish =
        pathU > 0.94 ? 1 - 0.04 * smoothstep((pathU - 0.94) / 0.06) : 1
      const slowPress = 1 / (1 + speedNorm(brush) * 0.72)
      const press = 0.34 + brush.pressure * 0.66
      const loaded = smoothstep((pathU - 0.12) / 0.16)
      const sweepThin =
        smoothstep((pathU - 0.38) / 0.2) *
        (1 - smoothstep((pathU - 0.66) / 0.18))
      const body = lerp(0.98, 0.78, sweepThin) * (0.86 + 0.14 * loaded)
      return (
        attack *
        finish *
        body *
        (0.34 + 0.66 * press) *
        (0.55 + 0.45 * slowPress)
      )
    }
    if (brush.gesture === 'touch') return 0.07 + 0.1 * brush.contact
    if (brush.gesture === 'lift') return 0.74 + 0.16 * brush.contact
    if (brush.gesture !== 'paint') return 0.68 + 0.32 * brush.contact
    const attack = u < 0.08 ? 0.88 + 0.12 * smoothstep(u / 0.08) : 1
    const finish = u > 0.94 ? 1 - 0.04 * smoothstep((u - 0.94) / 0.06) : 1
    return (0.62 + 0.38 * Math.sin(u * Math.PI)) * attack * finish
  }

  const bristleSpread = (brush: Brush) => {
    const wet = brush.kind === 'vermilion'
    const rest = (wet ? 36.4 : 22.8) * brushScale()
    const duration = Math.max(brush.gestureDuration, 0.001)
    const u = clamp(brush.gestureTime / duration, 0, 1)
    const slow = 1 / (1 + speedNorm(brush) * (wet ? 0.42 : 0.28))
    const press = 0.46 + brush.pressure * 0.54
    const contact =
      brush.gesture === 'lift'
        ? 0.9 + 0.1 * brush.contact
        : brush.contact * brush.contact * (3 - 2 * brush.contact)
    const travelGate =
      brush.kind === 'vermilion'
        ? 0.9 + 0.1 * smoothstep(brush.strokeTravel / (48 * brushScale()))
        : 0.88 + 0.12 * smoothstep(brush.strokeTravel / (40 * brushScale()))
    const cornerCalm = brush.kind === 'charcoal' && u > 0.4 && u < 0.6 ? 0.7 : 1
    const spread =
      rest *
      press *
      (0.08 + 0.92 * contact) *
      (0.32 + 0.68 * slow) *
      gestureWidth(brush) *
      travelGate *
      cornerCalm
    const cap = (wet ? 34.8 : 21.6) * brushScale()
    const open = smoothstep(
      brush.strokeTravel / ((wet ? 16 : 12) * brushScale()),
    )
    const floor =
      brush.gesture === 'paint' || brush.gesture === 'lift'
        ? rest * (wet ? 0.78 : 0.7) * contact * (0.74 + 0.26 * open)
        : 0
    const startBundle =
      brush.gesture === 'paint'
        ? 0.96 +
          0.04 *
            smoothstep(brush.strokeTravel / ((wet ? 18 : 12) * brushScale()))
        : 1
    const liftBundle =
      brush.gesture === 'lift' ? 0.94 + 0.06 * brush.contact : 1
    return Math.min(Math.max(spread, floor) * startBundle * liftBundle, cap)
  }

  const tipTarget = (brush: Brush, bristle: Bristle) => {
    const nx = Math.cos(brush.heading)
    const ny = Math.sin(brush.heading)
    const tx = -ny
    const ty = nx
    const spread = bristleSpread(brush)
    const duration = Math.max(brush.gestureDuration, 0.001)
    const u = clamp(brush.gestureTime / duration, 0, 1)
    const pathU =
      brush.kind === 'vermilion' ? vermilionProgress(u) : charcoalProgress(u)
    const endCalm =
      brush.gesture === 'lift'
        ? 0.42
        : brush.gesture === 'paint'
          ? 1 - 0.28 * smoothstep((pathU - 0.86) / 0.14)
          : 0.2
    const startOpen =
      brush.gesture === 'paint' || brush.gesture === 'lift'
        ? smoothstep(
            brush.strokeTravel /
              ((brush.kind === 'vermilion' ? 34 : 22) * brushScale()),
          )
        : 0
    const outer = Math.abs(bristle.across)
    const lead =
      (1 - outer) *
      (brush.kind === 'vermilion' ? 3.2 : 2.4) *
      brushScale() *
      (0.25 + bristle.seed * 0.9) *
      endCalm *
      startOpen
    const trail =
      ((brush.kind === 'vermilion' ? 5.4 : 4.2) *
        (0.35 + bristle.length * 0.8) *
        brushScale() *
        (0.32 + speedNorm(brush) * 0.55) *
        (0.45 + 0.55 * endCalm) +
        outer *
          (brush.kind === 'vermilion' ? 14 : 11) *
          brushScale() *
          (0.35 + bristle.seed * 0.8) *
          endCalm) *
      startOpen
    const flex =
      Math.sin(elapsed * 3.1 + bristle.seed * 11) *
      (brush.kind === 'vermilion' ? 0.16 : 0.1) *
      brush.contact
    const fray =
      (bristle.seed - 0.5) *
      (brush.kind === 'vermilion' ? 7 : 5) *
      brushScale() *
      (1 - startOpen) *
      (0.45 + Math.abs(bristle.across) * 0.7)
    return {
      x:
        brush.x +
        tx * (bristle.across * spread + flex) +
        nx * lead -
        nx * trail +
        nx * fray,
      y:
        brush.y +
        ty * (bristle.across * spread + flex) +
        ny * lead -
        ny * trail +
        ny * fray,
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
      const start = sampleSweep(brush.sweep, 0)
      brush.x = lerp(brush.travelFromX, start.x, t)
      brush.y = lerp(brush.travelFromY, start.y, t)
    } else if (brush.gesture === 'touch') {
      const point = sampleSweep(brush.sweep, 0)
      brush.x = point.x
      brush.y = point.y
    } else if (brush.gesture === 'lift') {
      const point = sampleSweep(brush.sweep, 0.972 + u * 0.028)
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
        ? 0.78 + 0.12 * brush.contact
        : brush.gesture === 'paint'
          ? 0.78 +
            0.22 *
              smoothstep(pathU / 0.08) *
              (1 - 0.12 * smoothstep((pathU - 0.88) / 0.12))
          : 0.7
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
      const startGrip =
        brush.gesture === 'paint' &&
        brush.strokeTravel < (wet ? 36 : 24) * brushScale()
          ? 3.4
          : 1
      const stiffness =
        baseStiffness * startGrip * (1 - outer * 0.08) * (1 - turnLag * 0.22)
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

  const stampBristles = (brush: Brush, rgb: [number, number, number]) => {
    const wet = brush.kind === 'vermilion'
    const fast = speedNorm(brush) > (wet ? 0.78 : 0.7)
    const duration = Math.max(brush.gestureDuration, 0.001)
    const pathU =
      brush.kind === 'vermilion'
        ? vermilionProgress(clamp(brush.gestureTime / duration, 0, 1))
        : charcoalProgress(clamp(brush.gestureTime / duration, 0, 1))
    const endFeather =
      brush.gesture === 'lift'
        ? 1 - brush.contact
        : pathU > 0.88
          ? smoothstep((pathU - 0.88) / 0.12)
          : 0
    paintCtx.lineCap = 'butt'
    paintCtx.lineJoin = 'round'

    for (const bristle of brush.bristles) {
      const outer = Math.abs(bristle.across)
      const liftDrop =
        brush.gesture === 'lift'
          ? (1 - brush.contact) * (0.18 + bristle.seed * 0.82)
          : 0
      const localContact = brush.contact * clamp(1 - liftDrop, 0, 1)
      if (localContact < 0.16) continue

      const startDelay =
        ((wet ? 12 : 9) + bristle.seed * (wet ? 18 : 14)) * brushScale()
      if (brush.gesture === 'paint' && brush.strokeTravel < startDelay) continue
      if (brush.gesture === 'paint' && brush.speed < 18 * brushScale()) continue

      const dx = bristle.x - bristle.px
      const dy = bristle.y - bristle.py
      const dist = Math.hypot(dx, dy)
      if (dist < 0.55 || dist > 110 * brushScale()) continue

      const edge = smoothstep((outer - 0.28) / 0.5)
      const along = Math.floor(
        brush.strokeTravel / ((wet ? 18 : 13) * brushScale()) +
          bristle.seed * 9,
      )
      const gap = hash(
        bristle.seed * 53 + along * 3.1 + brush.sweepIndex * 0.41,
      )
      const skipChance =
        (wet ? 0.012 : 0.04) +
        edge *
          (wet
            ? 0.14 + (fast ? 0.18 : 0.07) + endFeather * 0.3
            : 0.22 + (fast ? 0.16 : 0.07) + endFeather * 0.32) +
        endFeather * (0.1 + bristle.seed * 0.34)
      if (pathU > 0.04 && gap < skipChance) continue
      if (!wet && bristle.ink < 0.28 && edge > 0.35 && gap < 0.62) continue

      const core = 1 - outer * (wet ? 0.08 : 0.16)
      const shade = wet
        ? 0.96 + bristle.seed * 0.04
        : 0.93 + bristle.seed * 0.07
      const alpha =
        (wet ? 0.96 : 0.94) *
        Math.max(bristle.ink, wet ? 0.84 : 0.74) *
        localContact *
        core
      paintCtx.strokeStyle = `rgba(${Math.round(rgb[0] * shade)}, ${Math.round(rgb[1] * shade)}, ${Math.round(rgb[2] * shade)}, ${alpha})`
      paintCtx.lineWidth = Math.max(
        0.65,
        (wet ? 2.15 : 1.52) *
          (0.84 + brush.pressure * 0.22) *
          bristle.length *
          brushScale() *
          (0.8 + localContact * 0.2) *
          (0.88 + bristle.seed * 0.24) *
          (1 - outer * (wet ? 0.16 : 0.26)) *
          (1 - endFeather * (0.04 + bristle.seed * 0.1)) *
          (brush.strokeTravel < (wet ? 36 : 26) * brushScale()
            ? 0.72 +
              0.28 *
                smoothstep(
                  brush.strokeTravel / ((wet ? 36 : 26) * brushScale()),
                )
            : 1),
      )

      paintCtx.beginPath()
      paintCtx.moveTo(bristle.px, bristle.py)
      paintCtx.lineTo(bristle.x, bristle.y)
      paintCtx.stroke()
    }
  }

  const stampBrush = (brush: Brush) => {
    if (brush.gesture === 'travel' || brush.gesture === 'touch') {
      brush.strokeStarted = false
      return
    }
    if (brush.contact < 0.28) {
      brush.strokeStarted = false
      return
    }
    brush.strokeStarted = true
    const rgb = brush.kind === 'vermilion' ? VERMILION_RGB : CHARCOAL_RGB
    stampBristles(brush, rgb)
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
      const envelope = 0.78 + 0.22 * Math.sin(Math.PI * t) ** (dry ? 0.7 : 0.8)
      const pressureWave = dry
        ? 0.78 + 0.16 * Math.sin(t * Math.PI * 1.35 + 0.2)
        : 0.72 +
          0.28 * Math.sin(Math.PI * Math.min(1, t / 0.58)) ** 0.9 -
          0.1 *
            smoothstep((t - 0.4) / 0.12) *
            (1 - smoothstep((t - 0.68) / 0.14))
      const endHold =
        (0.78 + 0.22 * smoothstep(t / 0.08)) *
        (1 - 0.08 * smoothstep((t - 0.9) / 0.1))
      const width =
        maxWidth *
        (0.7 + 0.3 * envelope) *
        Math.max(0.62, pressureWave) *
        endHold
      left.push({
        x: points[i][0] + tx * width * 0.5,
        y: points[i][1] + ty * width * 0.5,
      })
      right.push({
        x: points[i][0] - tx * width * 0.5,
        y: points[i][1] - ty * width * 0.5,
      })
    }

    inkCtx.lineCap = 'butt'
    inkCtx.lineJoin = 'round'
    const filaments = dry ? 38 : 48
    for (let f = 0; f < filaments; f += 1) {
      const across =
        ((f + hash(f * 3.7 + (dry ? 1.4 : 0.2)) * 0.9) / filaments - 0.5) * 1.96
      const outer = Math.abs(across)
      const hairStart =
        hash(f * 5.7 + (dry ? 2.2 : 0.4)) * (dry ? 0.045 : 0.035) +
        outer * (dry ? 0.02 : 0.015)
      const hairEnd =
        0.955 +
        hash(f * 8.3 + (dry ? 1.6 : 0.9)) * 0.045 -
        outer * (dry ? 0.02 : 0.012)
      const shade = dry
        ? 0.94 + hash(f * 2.4) * 0.06
        : 0.96 + hash(f * 2.4) * 0.04
      inkCtx.strokeStyle = dry
        ? `rgba(${Math.round(37 * shade)}, ${Math.round(35 * shade)}, ${Math.round(33 * shade)}, ${0.92 + (1 - outer) * 0.07})`
        : `rgba(${Math.round(197 * shade)}, ${Math.round(46 * shade)}, ${Math.round(40 * shade)}, ${0.95 + (1 - outer) * 0.04})`
      inkCtx.lineWidth =
        (dry ? 1.16 : 1.3) *
        brushScale() *
        (0.82 + hash(f * 4.9) * 0.34) *
        (1 - outer * (dry ? 0.36 : 0.26))
      inkCtx.beginPath()
      let drawing = false
      for (let i = 0; i < points.length; i += 1) {
        const t = i / (points.length - 1)
        const spread = 0.9 + 0.1 * Math.sin(Math.PI * t)
        const x = lerp(left[i].x, right[i].x, 0.5 + across * 0.48 * spread)
        const y = lerp(left[i].y, right[i].y, 0.5 + across * 0.48 * spread)
        const edge = smoothstep((outer - 0.4) / 0.5)
        const tipFray =
          t > 0.9 &&
          hash(f * 4.4 + Math.floor(i / 2) + (dry ? 1.8 : 0.3)) <
            0.18 + outer * 0.42
        const gap =
          t < hairStart ||
          t > hairEnd ||
          tipFray ||
          (dry
            ? hash(f * 9.1 + Math.floor(i / 3) * 1.7 + f) <
              0.08 + edge * (0.34 + outer * 0.28)
            : hash(f * 6.4 + Math.floor(i / 4) * 2.1 + f) < 0.05 + edge * 0.36)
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
        brush.strokeStarted = false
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
        62 * brushScale(),
        sweepPoints(
          [
            [0.05, 0.64],
            [0.16, 0.5],
            [0.28, 0.4],
            [0.4, 0.44],
            [0.52, 0.54],
            [0.64, 0.46],
            [0.76, 0.32],
            [0.88, 0.24],
            [0.96, 0.22],
          ],
          72,
          true,
        ),
        false,
      )
      drawStaticRibbon(
        36 * brushScale(),
        sweepPoints(
          [
            [0.82, 0.12],
            [0.74, 0.2],
            [0.66, 0.34],
            [0.58, 0.4],
            [0.5, 0.5],
            [0.4, 0.58],
            [0.32, 0.7],
            [0.22, 0.78],
            [0.16, 0.86],
          ],
          72,
          true,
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
