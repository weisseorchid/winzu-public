/** Autonomous two-brush ink simulation. No pointer input. */

const VERMILION = '#C52E28'
const CHARCOAL = '#252321'

const BRISTLE_COUNT = 44
const DPR_CAP = 2
const FADE_EVERY = 2
const FADE_ALPHA = 0.028
const GHOST_SCRUB_EVERY = 75
const GHOST_ALPHA_CUTOFF = 10
const BRUSH_SCALE = 1.3

type BrushKind = 'vermilion' | 'charcoal'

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

interface Brush {
  kind: BrushKind
  x: number
  y: number
  vx: number
  vy: number
  heading: number
  angle: number
  reach: number
  speed: number
  pressure: number
  ink: number
  turnTimer: number
  phase: number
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
  return {
    kind,
    x,
    y,
    vx: Math.cos(heading) * (kind === 'vermilion' ? 86 : 48),
    vy: Math.sin(heading) * (kind === 'vermilion' ? 86 : 48),
    heading,
    angle: heading,
    reach: 1,
    speed: kind === 'vermilion' ? 86 : 48,
    pressure: 0.72,
    ink: 1,
    turnTimer: 0.4,
    phase: kind === 'vermilion' ? 0.15 : 1.9,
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

  const placeTip = (brush: Brush) => {
    brush.x = compass.x + Math.cos(brush.angle) * brush.reach
    brush.y = compass.y + Math.sin(brush.angle) * brush.reach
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
    brushes[0].reach = reach
    brushes[1].angle = 0.58
    brushes[1].reach = reach * 0.94
    for (const brush of brushes) {
      placeTip(brush)
      settleBristles(brush)
    }
  }

  const bristleSpread = (brush: Brush) => {
    const base = (brush.kind === 'vermilion' ? 4.8 : 3.6) * BRUSH_SCALE
    return base * (0.78 + brush.pressure * 0.42)
  }

  const tipTarget = (brush: Brush, bristle: Bristle) => {
    const nx = Math.cos(brush.heading)
    const ny = Math.sin(brush.heading)
    const tx = -ny
    const ty = nx
    const spread = bristleSpread(brush)
    const drag =
      (brush.kind === 'vermilion' ? 16 : 13) * bristle.length * BRUSH_SCALE
    const bend =
      Math.sin(elapsed * 6.5 + bristle.seed * 14) *
      (brush.kind === 'vermilion' ? 0.55 : 0.28)
    return {
      x: brush.x + tx * (bristle.across * spread + bend) - nx * drag,
      y: brush.y + ty * (bristle.across * spread + bend) - ny * drag,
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
    const margin = reach * 0.72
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

  const steerBrush = (brush: Brush, dt: number) => {
    brush.phase += dt * (brush.kind === 'vermilion' ? 0.62 : 0.4)
    const reach = nominalReach()
    const prevX = brush.x
    const prevY = brush.y

    if (brush.kind === 'vermilion') {
      brush.angle +=
        Math.sin(brush.phase * 1.05) * 0.95 * dt +
        Math.sin(brush.phase * 0.41 + 0.8) * 0.5 * dt +
        0.22 * dt
      brush.reach = lerp(
        brush.reach,
        reach * (0.9 + Math.sin(brush.phase * 0.85) * 0.12),
        1 - Math.exp(-dt * 1.6),
      )
      brush.pressure = 0.66 + Math.sin(brush.phase * 1.25) * 0.2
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
        reach * (0.86 + Math.sin(brush.phase * 0.6) * 0.06),
        1 - Math.exp(-dt * 1.3),
      )
      brush.pressure = 0.5 + Math.sin(brush.phase) * 0.14
    }

    brush.reach = clamp(brush.reach, reach * 0.72, reach * 1.08)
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
      brush.reach = Math.min(brush.reach, reach * 0.92)
      placeTip(brush)
    }

    brush.vx = (brush.x - prevX) / Math.max(dt, 0.008)
    brush.vy = (brush.y - prevY) / Math.max(dt, 0.008)
    brush.speed = Math.hypot(brush.vx, brush.vy)
    if (brush.speed > 0.4) {
      brush.heading = Math.atan2(brush.vy, brush.vx)
    }

    const deplete = brush.kind === 'vermilion' ? 0.035 : 0.055
    brush.ink = clamp(brush.ink - deplete * dt, 0.12, 1)
    if (brush.ink < 0.28) brush.ink = clamp(brush.ink + dt * 0.22, 0, 1)
  }

  const stepBristles = (brush: Brush, dt: number) => {
    const stiffness = brush.kind === 'vermilion' ? 64 : 86
    const damping = brush.kind === 'vermilion' ? 11 : 14
    const friction = brush.kind === 'vermilion' ? 0.12 : 0.22

    for (const bristle of brush.bristles) {
      bristle.px = bristle.x
      bristle.py = bristle.y
      const target = tipTarget(brush, bristle)
      const ax = (target.x - bristle.x) * stiffness - bristle.vx * damping
      const ay = (target.y - bristle.y) * stiffness - bristle.vy * damping
      bristle.vx = (bristle.vx + ax * dt) * (1 - friction * dt * 6)
      bristle.vy = (bristle.vy + ay * dt) * (1 - friction * dt * 6)
      bristle.x += bristle.vx * dt
      bristle.y += bristle.vy * dt

      const load = brush.ink * (0.62 + brush.pressure * 0.38)
      const drain = brush.kind === 'vermilion' ? 0.08 : 0.14
      bristle.ink = clamp(bristle.ink - drain * dt + 0.1 * dt, 0.08, load)
    }
  }

  const stampBrush = (brush: Brush) => {
    const rgb = brush.kind === 'vermilion' ? VERMILION_RGB : CHARCOAL_RGB
    const wet = brush.kind === 'vermilion'
    const slow = brush.speed < (wet ? 58 : 32)

    inkCtx.lineCap = 'round'
    inkCtx.lineJoin = 'round'

    for (const bristle of brush.bristles) {
      const dx = bristle.x - bristle.px
      const dy = bristle.y - bristle.py
      const dist = Math.hypot(dx, dy)
      const dry = bristle.ink < 0.34 || brush.ink < 0.3
      if (dry) {
        stampDry(bristle, rgb, wet)
        continue
      }

      const alpha =
        (wet ? 0.36 : 0.58) * bristle.ink * (0.7 + brush.pressure * 0.3)
      inkCtx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
      inkCtx.lineWidth =
        (wet ? 0.82 : 0.7) *
        (0.75 + brush.pressure * 0.35) *
        bristle.length *
        BRUSH_SCALE
      inkCtx.beginPath()
      inkCtx.moveTo(bristle.px, bristle.py)
      inkCtx.lineTo(bristle.x, bristle.y)
      inkCtx.stroke()

      inkCtx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha * 0.9})`
      inkCtx.beginPath()
      inkCtx.arc(bristle.x, bristle.y, inkCtx.lineWidth * 0.48, 0, Math.PI * 2)
      inkCtx.fill()

      if (wet && slow && dist < 1.8) {
        inkCtx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${0.06 + bristle.ink * 0.05})`
        inkCtx.beginPath()
        inkCtx.ellipse(
          bristle.x,
          bristle.y,
          (1.7 + brush.pressure * 0.8) * BRUSH_SCALE,
          (1.15 + brush.pressure * 0.4) * BRUSH_SCALE,
          brush.heading,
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
  ) => {
    const dx = bristle.x - bristle.px
    const dy = bristle.y - bristle.py
    const dist = Math.max(Math.hypot(dx, dy), 0.5)
    const steps = Math.max(2, Math.ceil(dist / 1.15))
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps
      const grain = hash(
        bristle.seed * 40 + fadeTick * 0.13 + i * 2.7 + bristle.x,
      )
      if (grain < (wet ? 0.34 : 0.48)) continue
      const x = bristle.px + dx * t
      const y = bristle.py + dy * t
      const alpha = (0.12 + bristle.ink * 0.22) * (0.45 + grain * 0.55)
      inkCtx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
      const size = (0.4 + grain * 0.65) * BRUSH_SCALE
      inkCtx.fillRect(x, y, size, size * (0.55 + grain * 0.5))
    }
  }

  const drawBrushBody = (brush: Brush) => {
    const dx = brush.x - compass.x
    const dy = brush.y - compass.y
    const span = Math.max(Math.hypot(dx, dy), 1)
    const nx = dx / span
    const ny = dy / span
    const tx = -ny
    const ty = nx
    const scale = brushScale()
    const ferruleLen = 13 * scale
    const ferruleWidth = (brush.kind === 'vermilion' ? 11.5 : 9.5) * scale
    const contactX = brush.x
    const contactY = brush.y
    const ferruleTipX = contactX - nx * 22 * scale
    const ferruleTipY = contactY - ny * 22 * scale
    const ferruleBackX = ferruleTipX - nx * ferruleLen
    const ferruleBackY = ferruleTipY - ny * ferruleLen
    const handleEndX = compass.x
    const handleEndY = compass.y
    const rgb = brush.kind === 'vermilion' ? VERMILION_RGB : CHARCOAL_RGB

    visibleCtx.save()
    visibleCtx.lineCap = 'round'
    visibleCtx.lineJoin = 'round'

    for (const bristle of brush.bristles) {
      const rootX = ferruleTipX + tx * bristle.across * ferruleWidth * 0.38
      const rootY = ferruleTipY + ty * bristle.across * ferruleWidth * 0.38
      const midX = lerp(rootX, bristle.x, 0.52) - nx * 2.2 * scale
      const midY = lerp(rootY, bristle.y, 0.52) - ny * 2.2 * scale
      visibleCtx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${0.62 + bristle.ink * 0.3})`
      visibleCtx.lineWidth = 0.62 * scale
      visibleCtx.beginPath()
      visibleCtx.moveTo(rootX, rootY)
      visibleCtx.quadraticCurveTo(midX, midY, bristle.x, bristle.y)
      visibleCtx.stroke()
    }

    visibleCtx.fillStyle = '#9a9790'
    visibleCtx.beginPath()
    visibleCtx.moveTo(
      ferruleBackX + tx * ferruleWidth * 0.4,
      ferruleBackY + ty * ferruleWidth * 0.4,
    )
    visibleCtx.lineTo(
      ferruleBackX - tx * ferruleWidth * 0.4,
      ferruleBackY - ty * ferruleWidth * 0.4,
    )
    visibleCtx.lineTo(
      ferruleTipX - tx * ferruleWidth * 0.48,
      ferruleTipY - ty * ferruleWidth * 0.48,
    )
    visibleCtx.lineTo(
      ferruleTipX + tx * ferruleWidth * 0.48,
      ferruleTipY + ty * ferruleWidth * 0.48,
    )
    visibleCtx.closePath()
    visibleCtx.fill()
    visibleCtx.strokeStyle = '#d4d0c8'
    visibleCtx.lineWidth = 0.8 * scale
    visibleCtx.beginPath()
    visibleCtx.moveTo(
      ferruleBackX + tx * ferruleWidth * 0.18,
      ferruleBackY + ty * ferruleWidth * 0.18,
    )
    visibleCtx.lineTo(
      ferruleTipX + tx * ferruleWidth * 0.22,
      ferruleTipY + ty * ferruleWidth * 0.22,
    )
    visibleCtx.stroke()

    visibleCtx.strokeStyle = '#6a4630'
    visibleCtx.lineWidth = 5.2 * scale
    visibleCtx.beginPath()
    visibleCtx.moveTo(handleEndX, handleEndY)
    visibleCtx.lineTo(ferruleBackX, ferruleBackY)
    visibleCtx.stroke()
    visibleCtx.strokeStyle = '#8d5d3d'
    visibleCtx.lineWidth = 1.7 * scale
    visibleCtx.beginPath()
    visibleCtx.moveTo(
      handleEndX + tx * 0.9 * scale,
      handleEndY + ty * 0.9 * scale,
    )
    visibleCtx.lineTo(
      ferruleBackX + tx * 0.9 * scale,
      ferruleBackY + ty * 0.9 * scale,
    )
    visibleCtx.stroke()

    visibleCtx.restore()
  }

  const composite = () => {
    visibleCtx.save()
    visibleCtx.setTransform(1, 0, 0, 1, 0, 0)
    visibleCtx.clearRect(0, 0, pixelWidth, pixelHeight)
    visibleCtx.drawImage(ink, 0, 0)
    visibleCtx.restore()
    visibleCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
    for (const brush of brushes) drawBrushBody(brush)
    const hinge = 3.4 * brushScale()
    visibleCtx.fillStyle = '#5a3a28'
    visibleCtx.beginPath()
    visibleCtx.arc(compass.x, compass.y, hinge, 0, Math.PI * 2)
    visibleCtx.fill()
    visibleCtx.fillStyle = '#c5c2bb'
    visibleCtx.beginPath()
    visibleCtx.arc(compass.x, compass.y, hinge * 0.38, 0, Math.PI * 2)
    visibleCtx.fill()
  }

  const drawStaticStroke = (
    color: string,
    width: number,
    points: Array<[number, number]>,
  ) => {
    if (points.length < 2) return
    inkCtx.strokeStyle = color
    inkCtx.lineWidth = width
    inkCtx.lineCap = 'round'
    inkCtx.lineJoin = 'round'
    inkCtx.beginPath()
    inkCtx.moveTo(points[0][0], points[0][1])
    for (let i = 1; i < points.length - 1; i += 1) {
      const midX = (points[i][0] + points[i + 1][0]) / 2
      const midY = (points[i][1] + points[i + 1][1]) / 2
      inkCtx.quadraticCurveTo(points[i][0], points[i][1], midX, midY)
    }
    const last = points[points.length - 1]
    inkCtx.lineTo(last[0], last[1])
    inkCtx.stroke()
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
      brushes[0].reach = reach
      brushes[0].heading = -0.2
      brushes[1].angle = 0.62
      brushes[1].reach = reach * 0.94
      brushes[1].heading = 0.35
      placeTip(brushes[0])
      placeTip(brushes[1])
      drawStaticStroke('rgba(197, 46, 40, 0.58)', 2.1 * BRUSH_SCALE, [
        [
          compass.x + Math.cos(-1.7) * reach,
          compass.y + Math.sin(-1.7) * reach,
        ],
        [
          compass.x + Math.cos(-1.25) * reach,
          compass.y + Math.sin(-1.25) * reach,
        ],
        [brushes[0].x, brushes[0].y],
      ])
      drawStaticStroke('rgba(197, 46, 40, 0.42)', 1.4 * BRUSH_SCALE, [
        [w * 0.28, h * 0.7],
        [w * 0.4, h * 0.6],
        [w * 0.5, h * 0.68],
      ])
      drawStaticStroke('rgba(37, 35, 33, 0.66)', 1.5 * BRUSH_SCALE, [
        [
          compass.x + Math.cos(1.15) * brushes[1].reach,
          compass.y + Math.sin(1.15) * brushes[1].reach,
        ],
        [
          compass.x + Math.cos(0.88) * brushes[1].reach,
          compass.y + Math.sin(0.88) * brushes[1].reach,
        ],
        [brushes[1].x, brushes[1].y],
      ])
      settleBristles(brushes[0])
      settleBristles(brushes[1])
      composite()
    },
    destroy() {
      ready = false
      brushes = []
    },
  }
}
