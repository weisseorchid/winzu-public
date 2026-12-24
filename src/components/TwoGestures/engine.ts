/** Autonomous two-brush ink simulation. No pointer input. Brushes stay invisible. */

const VERMILION = '#C52E28'
const CHARCOAL = '#252321'

const BRISTLE_COUNT = 36
const DPR_CAP = 2
const FADE_EVERY = 2
const FADE_ALPHA = 0.015
const GHOST_SCRUB_EVERY = 90
const GHOST_ALPHA_CUTOFF = 12
const BRUSH_SCALE = 1.3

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

interface Brush {
  kind: BrushKind
  x: number
  y: number
  vx: number
  vy: number
  heading: number
  flexHeading: number
  angle: number
  reach: number
  tilt: number
  speed: number
  pressure: number
  ink: number
  turnTimer: number
  phase: number
  gesture: GesturePhase
  gestureTime: number
  gestureDuration: number
  contact: number
  strokeTravel: number
  hasRibbon: boolean
  prevLeft: Point
  prevRight: Point
  bristles: Bristle[]
}

interface Compass {
  x: number
  y: number
  vx: number
  vy: number
  phase: number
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
    angle: heading,
    reach: 1,
    tilt: 0.4,
    speed: kind === 'vermilion' ? 86 : 48,
    pressure: 0.72,
    ink: 1,
    turnTimer: 0.4,
    phase: kind === 'vermilion' ? 0.15 : 1.9,
    gesture: startGesture,
    gestureTime: 0,
    gestureDuration: kind === 'vermilion' ? 0.14 : 0.62,
    contact: kind === 'vermilion' ? 0.08 : 0,
    strokeTravel: 0,
    hasRibbon: false,
    prevLeft: { x: 0, y: 0 },
    prevRight: { x: 0, y: 0 },
    bristles: makeBristles(kind),
  }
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

  let cssWidth = 1
  let cssHeight = 1
  let dpr = 1
  let pixelWidth = 1
  let pixelHeight = 1
  let fadeTick = 0
  let elapsed = 0
  let brushes: Brush[] = []
  let compass: Compass = { x: 0, y: 0, vx: 18, vy: 8, phase: 0.4 }
  let ready = false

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
    seedBrushes()
    ready = true
  }

  const brushScale = () =>
    clamp(Math.min(cssWidth, cssHeight) / 720, 0.72, 1.15) * BRUSH_SCALE

  const nominalReach = () => {
    const scale = brushScale()
    return (78 + 13 + 22) * scale
  }

  const projectedReach = (brush: Brush, base: number) => {
    const wrist =
      brush.kind === 'vermilion'
        ? 0.9 +
          0.22 * Math.sin(brush.phase * 2.15) +
          0.1 * Math.sin(brush.phase * 3.55 + 0.6) +
          0.06 * Math.sin(brush.phase * 5.05 + 1.4)
        : 0.92 +
          0.18 * Math.sin(brush.phase * 1.7 + 1.3) +
          0.1 * Math.sin(brush.phase * 2.95) +
          0.06 * Math.sin(brush.phase * 4.4 + 0.5)
    const tilt =
      brush.kind === 'vermilion'
        ? 0.16 + 0.9 * (0.5 + 0.5 * Math.sin(brush.phase * 1.85 + 0.4))
        : 0.2 + 0.76 * (0.5 + 0.5 * Math.sin(brush.phase * 1.35 + 2.1))
    brush.tilt = tilt
    const foreshorten = 0.56 + 0.44 * Math.cos(tilt)
    const spiral =
      brush.kind === 'vermilion'
        ? 0.1 * Math.sin(brush.angle * 1.55 + brush.phase * 0.7)
        : 0.08 * Math.sin(brush.angle * 1.25 - brush.phase * 0.55)
    const projected = wrist * foreshorten + spiral
    const mapped = 0.85 + 0.4 * Math.tanh((projected - 0.88) / 0.2)
    return clamp(base * mapped, base * 0.45, base * 1.25)
  }

  const placeTip = (brush: Brush) => {
    brush.x = compass.x + Math.cos(brush.angle) * brush.reach
    brush.y = compass.y + Math.sin(brush.angle) * brush.reach
  }

  const gestureDuration = (brush: Brush, gesture: GesturePhase) => {
    const wet = brush.kind === 'vermilion'
    const wave = 0.5 + 0.5 * Math.sin(brush.phase * 0.92 + (wet ? 0.2 : 1.4))
    if (gesture === 'touch') return wet ? 0.16 : 0.12
    if (gesture === 'lift') return wet ? 0.2 : 0.16
    if (gesture === 'travel') return (wet ? 0.38 : 0.52) + wave * 0.22
    return (wet ? 2.15 : 1.7) + wave * 0.85
  }

  const beginGesture = (brush: Brush, gesture: GesturePhase) => {
    brush.gesture = gesture
    brush.gestureTime = 0
    brush.gestureDuration = gestureDuration(brush, gesture)
    if (gesture === 'touch') {
      brush.strokeTravel = 0
      brush.hasRibbon = false
      brush.ink = clamp(brush.ink + 0.28, 0.35, 1)
    }
    if (gesture === 'travel') {
      brush.contact = 0
      brush.hasRibbon = false
    }
  }

  const seedBrushes = () => {
    const reach = nominalReach()
    compass = {
      x: cssWidth * 0.5,
      y: cssHeight * 0.48,
      vx: 16,
      vy: 7,
      phase: 0.4,
    }
    brushes = [
      makeBrush('vermilion', 0, 0, -0.72),
      makeBrush('charcoal', 0, 0, 0.58),
    ]
    brushes[0].angle = -0.72
    brushes[0].reach = projectedReach(brushes[0], reach)
    brushes[1].angle = 0.58
    brushes[1].reach = projectedReach(brushes[1], reach * 0.94)
    for (const brush of brushes) {
      placeTip(brush)
      brush.flexHeading = brush.heading
      settleBristles(brush)
    }
  }

  const cruiseSpeed = (brush: Brush) =>
    (brush.kind === 'vermilion' ? 78 : 46) * brushScale()

  const speedNorm = (brush: Brush) =>
    clamp(brush.speed / Math.max(cruiseSpeed(brush), 1), 0, 2.2)

  const bristleSpread = (brush: Brush) => {
    const wet = brush.kind === 'vermilion'
    const rest = (wet ? 6.1 : 3.9) * brushScale()
    const slow = 1 / (1 + speedNorm(brush) * (wet ? 1.35 : 1.05))
    const press = 0.32 + brush.pressure * 0.68
    const contact = brush.contact * brush.contact * (3 - 2 * brush.contact)
    return rest * press * (0.08 + 0.92 * contact) * (0.34 + 0.66 * slow)
  }

  const tipTarget = (brush: Brush, bristle: Bristle) => {
    const nx = Math.cos(brush.flexHeading)
    const ny = Math.sin(brush.flexHeading)
    const tx = -ny
    const ty = nx
    const spread = bristleSpread(brush)
    const trail =
      (brush.kind === 'vermilion' ? 6.2 : 5.1) *
      bristle.length *
      brushScale() *
      (0.38 + speedNorm(brush) * 0.92)
    const flex =
      Math.sin(elapsed * 5.4 + bristle.seed * 11) *
      (brush.kind === 'vermilion' ? 0.42 : 0.22) *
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

  const steerCompass = (dt: number) => {
    compass.phase += dt * 0.28
    const reach = nominalReach()
    const margin = Math.min(Math.min(cssWidth, cssHeight) * 0.28, reach * 1.28)
    const cx = cssWidth * 0.5
    const cy = cssHeight * 0.5
    let desiredX = Math.sin(compass.phase * 0.7) * 22
    let desiredY = Math.cos(compass.phase * 0.53 + 0.6) * 16
    if (
      compass.x < margin ||
      compass.x > cssWidth - margin ||
      compass.y < margin ||
      compass.y > cssHeight - margin
    ) {
      desiredX = (cx - compass.x) * 0.55
      desiredY = (cy - compass.y) * 0.55
    }
    compass.vx = lerp(compass.vx, desiredX, 1 - Math.exp(-dt * 1.4))
    compass.vy = lerp(compass.vy, desiredY, 1 - Math.exp(-dt * 1.4))
    compass.x = clamp(compass.x + compass.vx * dt, margin, cssWidth - margin)
    compass.y = clamp(compass.y + compass.vy * dt, margin, cssHeight - margin)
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
      if (brush.gestureTime >= brush.gestureDuration)
        beginGesture(brush, 'paint')
      return
    }

    if (brush.gesture === 'paint') {
      brush.contact = 1
      brush.strokeTravel += brush.speed * dt
      const maxTravel = (brush.kind === 'vermilion' ? 310 : 220) * brushScale()
      const nearEdge =
        brush.x < 18 * BRUSH_SCALE ||
        brush.x > cssWidth - 18 * BRUSH_SCALE ||
        brush.y < 18 * BRUSH_SCALE ||
        brush.y > cssHeight - 18 * BRUSH_SCALE
      if (
        brush.gestureTime >= brush.gestureDuration ||
        brush.strokeTravel > maxTravel ||
        brush.ink < 0.18 ||
        nearEdge
      ) {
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
    const reach = nominalReach()
    const prevX = brush.x
    const prevY = brush.y

    if (brush.kind === 'vermilion') {
      brush.angle +=
        Math.sin(brush.phase * 1.05) * 0.48 * dt +
        Math.sin(brush.phase * 0.41 + 0.8) * 0.26 * dt +
        0.1 * dt
      brush.reach = lerp(
        brush.reach,
        projectedReach(brush, reach),
        1 - Math.exp(-dt * 4.4),
      )
    } else {
      brush.turnTimer -= dt
      if (brush.turnTimer <= 0) {
        const sharp = hash(elapsed * 11.3 + brush.phase) > 0.38
        brush.angle +=
          (sharp ? 0.42 : 0.16) * (hash(brush.phase * 7.7) > 0.5 ? 1 : -1)
        brush.turnTimer = sharp
          ? 0.38 + hash(brush.phase * 2.2) * 0.28
          : 0.7 + hash(brush.phase) * 0.35
      }
      brush.reach = lerp(
        brush.reach,
        projectedReach(brush, reach * 0.94),
        1 - Math.exp(-dt * 2.6),
      )
    }

    brush.reach = clamp(brush.reach, reach * 0.45, reach * 1.25)
    placeTip(brush)

    const tipMargin = 10 * BRUSH_SCALE
    if (
      brush.x < tipMargin ||
      brush.x > cssWidth - tipMargin ||
      brush.y < tipMargin ||
      brush.y > cssHeight - tipMargin
    ) {
      brush.angle = Math.atan2(
        cssHeight * 0.5 - compass.y,
        cssWidth * 0.5 - compass.x,
      )
      brush.reach = Math.min(brush.reach, reach * 0.88)
      placeTip(brush)
    }

    brush.vx = (brush.x - prevX) / Math.max(dt, 0.008)
    brush.vy = (brush.y - prevY) / Math.max(dt, 0.008)
    brush.speed = Math.hypot(brush.vx, brush.vy)
    if (brush.speed > 0.4) {
      brush.heading = Math.atan2(brush.vy, brush.vx)
    }

    updateGesture(brush, dt)

    const follow =
      brush.kind === 'vermilion'
        ? 1 - Math.exp(-dt * (5.2 + speedNorm(brush) * 1.4))
        : 1 - Math.exp(-dt * (6.4 + speedNorm(brush) * 1.1))
    brush.flexHeading += wrapAngle(brush.heading - brush.flexHeading) * follow

    const wrist =
      brush.kind === 'vermilion'
        ? 0.56 + Math.sin(brush.phase * 1.25) * 0.18 + (1 - brush.tilt) * 0.12
        : 0.42 + Math.sin(brush.phase) * 0.12 + (1 - brush.tilt) * 0.1
    const slowPress = 1 / (1 + speedNorm(brush) * 0.85)
    brush.pressure = clamp(
      brush.contact * (0.34 + 0.66 * wrist) * (0.62 + 0.38 * slowPress),
      0,
      1,
    )

    const deplete =
      (brush.kind === 'vermilion' ? 0.05 : 0.08) *
      brush.contact *
      (0.55 + brush.pressure * 0.45)
    brush.ink = clamp(brush.ink - deplete * dt, 0.08, 1)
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

      const load = brush.ink * (0.55 + brush.pressure * 0.45) * brush.contact
      const drain = wet ? 0.07 : 0.16
      bristle.ink = clamp(
        bristle.ink - drain * dt * (0.4 + speedNorm(brush) * 0.6) + 0.12 * dt,
        0.06,
        Math.max(0.08, load),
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
    const minHalf = bristleSpread(brush) * 0.28
    minAcross = Math.min(minAcross, -minHalf)
    maxAcross = Math.max(maxAcross, minHalf)
    const taper = 0.08 + brush.contact * 0.92
    const mid = (minAcross + maxAcross) * 0.5
    minAcross = mid + (minAcross - mid) * taper
    maxAcross = mid + (maxAcross - mid) * taper
    return {
      left: { x: center.x + tx * minAcross, y: center.y + ty * minAcross },
      right: { x: center.x + tx * maxAcross, y: center.y + ty * maxAcross },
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
    const density =
      brush.ink * brush.pressure * brush.contact * (0.42 + 0.58 * slow)
    const alpha = (wet ? 0.11 : 0.035) * density
    inkCtx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
    inkCtx.beginPath()
    inkCtx.moveTo(brush.prevLeft.x, brush.prevLeft.y)
    inkCtx.lineTo(left.x, left.y)
    inkCtx.lineTo(right.x, right.y)
    inkCtx.lineTo(brush.prevRight.x, brush.prevRight.y)
    inkCtx.closePath()
    inkCtx.fill()
  }

  const stampBristles = (brush: Brush, rgb: [number, number, number]) => {
    const wet = brush.kind === 'vermilion'
    const slow = speedNorm(brush) < (wet ? 0.72 : 0.58)
    inkCtx.lineCap = 'round'
    inkCtx.lineJoin = 'round'

    for (const bristle of brush.bristles) {
      const outer = Math.abs(bristle.across)
      const tipBias = 1 - outer * (1 - brush.contact) * 0.92
      const localContact = brush.contact * clamp(tipBias, 0, 1)
      if (localContact < 0.04) continue

      const dx = bristle.x - bristle.px
      const dy = bristle.y - bristle.py
      const dist = Math.hypot(dx, dy)
      const paper = hash(
        bristle.seed * 37 +
          Math.floor(bristle.x * 0.35) * 0.17 +
          Math.floor(bristle.y * 0.35),
      )
      const dry =
        bristle.ink < (wet ? 0.28 : 0.4) ||
        brush.ink < (wet ? 0.24 : 0.34) ||
        (!wet && paper < 0.3) ||
        (wet && outer > 0.78 && paper < 0.16)

      if (dry) {
        stampDry(bristle, rgb, wet, localContact)
        continue
      }

      const speedThin = 1 / (1 + speedNorm(brush) * 0.85)
      const core = 1 - outer * (wet ? 0.22 : 0.34)
      const alpha =
        (wet ? 0.42 : 0.54) *
        bristle.ink *
        localContact *
        core *
        (0.58 + brush.pressure * 0.42) *
        (0.78 + speedThin * 0.22)
      inkCtx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
      inkCtx.lineWidth =
        (wet ? 0.96 : 0.66) *
        (0.46 + brush.pressure * 0.66) *
        bristle.length *
        brushScale() *
        (0.36 + speedThin * 0.64) *
        (0.18 + localContact * 0.82)
      inkCtx.beginPath()
      inkCtx.moveTo(bristle.px, bristle.py)
      inkCtx.lineTo(bristle.x, bristle.y)
      inkCtx.stroke()

      if (wet && slow && dist < 1.7 && brush.pressure > 0.42) {
        inkCtx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${0.05 + bristle.ink * 0.05})`
        inkCtx.beginPath()
        inkCtx.ellipse(
          bristle.x,
          bristle.y,
          (1.55 + brush.pressure * 0.85) * brushScale(),
          (1.05 + brush.pressure * 0.4) * brushScale(),
          brush.flexHeading,
          0,
          Math.PI * 2,
        )
        inkCtx.fill()
      }
    }
  }

  const stampDry = (
    bristle: Bristle,
    rgb: [number, number, number],
    wet: boolean,
    contact: number,
  ) => {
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
      if (grain < (wet ? 0.38 : 0.5)) continue
      const x = bristle.px + dx * t
      const y = bristle.py + dy * t
      const alpha = (0.1 + bristle.ink * 0.24) * (0.4 + grain * 0.6) * contact
      inkCtx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
      const size = (0.38 + grain * 0.7) * brushScale() * (0.4 + contact * 0.6)
      inkCtx.fillRect(x, y, size, size * (0.5 + grain * 0.55))
    }
  }

  const stampBrush = (brush: Brush) => {
    if (brush.contact < 0.035) {
      brush.hasRibbon = false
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
      brush.hasRibbon = true
    }

    fillRibbon(brush, edges.left, edges.right, rgb)
    stampBristles(brush, rgb)
    brush.prevLeft = edges.left
    brush.prevRight = edges.right
  }

  const composite = () => {
    visibleCtx.save()
    visibleCtx.setTransform(1, 0, 0, 1, 0, 0)
    visibleCtx.clearRect(0, 0, pixelWidth, pixelHeight)
    visibleCtx.drawImage(ink, 0, 0)
    visibleCtx.restore()
  }

  const drawStaticRibbon = (
    color: string,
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
      const envelope = Math.sin(Math.PI * t) ** 0.72
      const width = maxWidth * (0.12 + 0.88 * envelope)
      left.push({
        x: points[i][0] + tx * width * 0.5,
        y: points[i][1] + ty * width * 0.5,
      })
      right.push({
        x: points[i][0] - tx * width * 0.5,
        y: points[i][1] - ty * width * 0.5,
      })
    }

    inkCtx.fillStyle = color
    inkCtx.beginPath()
    inkCtx.moveTo(left[0].x, left[0].y)
    for (let i = 1; i < left.length; i += 1) inkCtx.lineTo(left[i].x, left[i].y)
    for (let i = right.length - 1; i >= 0; i -= 1) {
      inkCtx.lineTo(right[i].x, right[i].y)
    }
    inkCtx.closePath()
    inkCtx.fill()

    inkCtx.lineCap = 'round'
    inkCtx.lineJoin = 'round'
    const filaments = dry ? 5 : 7
    for (let f = 0; f < filaments; f += 1) {
      const across = (f / (filaments - 1) - 0.5) * 1.6
      inkCtx.strokeStyle = color
      inkCtx.lineWidth = dry ? 0.55 : 0.7
      inkCtx.beginPath()
      for (let i = 0; i < points.length; i += 1) {
        const t = i / (points.length - 1)
        const envelope = Math.sin(Math.PI * t) ** 0.72
        const x = lerp(left[i].x, right[i].x, 0.5 + across * 0.28 * envelope)
        const y = lerp(left[i].y, right[i].y, 0.5 + across * 0.28 * envelope)
        if (dry && hash(f * 9.1 + i * 1.7) < 0.28) {
          inkCtx.stroke()
          inkCtx.beginPath()
          continue
        }
        if (i === 0) inkCtx.moveTo(x, y)
        else inkCtx.lineTo(x, y)
      }
      inkCtx.stroke()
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
      steerCompass(step)
      for (const brush of brushes) {
        steerBrush(brush, step)
        stepBristles(brush, step)
        stampBrush(brush)
      }
      composite()
    },
    drawStatic() {
      if (!ready) return
      inkCtx.clearRect(0, 0, cssWidth, cssHeight)
      const w = cssWidth
      const h = cssHeight
      const reach = nominalReach()
      compass.x = w * 0.5
      compass.y = h * 0.46
      brushes[0].angle = -0.85
      brushes[0].reach = reach * 1.12
      brushes[0].heading = -0.2
      brushes[1].angle = 0.62
      brushes[1].reach = reach * 0.7
      brushes[1].heading = 0.35
      placeTip(brushes[0])
      placeTip(brushes[1])
      const spiralPoints = (
        startAngle: number,
        endAngle: number,
        startReach: number,
        endReach: number,
        steps: number,
        bow: number,
      ) => {
        const points: Array<[number, number]> = []
        for (let i = 0; i <= steps; i += 1) {
          const t = i / steps
          const eased = t * t * (3 - 2 * t)
          const angle = lerp(startAngle, endAngle, t)
          const radius =
            lerp(startReach, endReach, eased) + Math.sin(t * Math.PI) * bow
          points.push([
            compass.x + Math.cos(angle) * radius,
            compass.y + Math.sin(angle) * radius,
          ])
        }
        return points
      }
      drawStaticRibbon(
        'rgba(197, 46, 40, 0.72)',
        8.2 * BRUSH_SCALE,
        spiralPoints(-2.85, 0.15, reach * 0.5, reach * 1.2, 28, reach * 0.16),
        false,
      )
      drawStaticRibbon(
        'rgba(197, 46, 40, 0.5)',
        5.6 * BRUSH_SCALE,
        spiralPoints(0.05, 2.35, reach * 1.22, reach * 0.5, 24, -reach * 0.12),
        false,
      )
      drawStaticRibbon(
        'rgba(37, 35, 33, 0.78)',
        5.1 * BRUSH_SCALE,
        spiralPoints(2.25, 0.15, reach * 0.48, reach * 1.05, 22, reach * 0.14),
        true,
      )
      composite()
    },
    destroy() {
      ready = false
      brushes = []
    },
  }
}
