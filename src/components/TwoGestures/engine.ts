/** Autonomous two-brush ink simulation. No pointer input. */

const VERMILION = '#C52E28'
const CHARCOAL = '#252321'

const BRISTLE_COUNT = 44
const DPR_CAP = 2
const FADE_EVERY = 2
const FADE_ALPHA = 0.028
const GHOST_SCRUB_EVERY = 75
const GHOST_ALPHA_CUTOFF = 10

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
  speed: number
  pressure: number
  ink: number
  turnTimer: number
  phase: number
  bristles: Bristle[]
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

function wrapAngle(delta: number) {
  let next = delta
  while (next > Math.PI) next -= Math.PI * 2
  while (next < -Math.PI) next += Math.PI * 2
  return next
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

  const seedBrushes = () => {
    brushes = [
      makeBrush('vermilion', cssWidth * 0.3, cssHeight * 0.4, -0.4),
      makeBrush('charcoal', cssWidth * 0.7, cssHeight * 0.62, Math.PI * 0.78),
    ]
    for (const brush of brushes) settleBristles(brush)
  }

  const bristleSpread = (brush: Brush) => {
    const base = brush.kind === 'vermilion' ? 4.8 : 3.6
    return base * (0.78 + brush.pressure * 0.42)
  }

  const tipTarget = (brush: Brush, bristle: Bristle) => {
    const nx = Math.cos(brush.heading)
    const ny = Math.sin(brush.heading)
    const tx = -ny
    const ty = nx
    const spread = bristleSpread(brush)
    const drag = (brush.kind === 'vermilion' ? 16 : 13) * bristle.length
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

  const steerBrush = (brush: Brush, dt: number) => {
    brush.phase += dt * (brush.kind === 'vermilion' ? 0.62 : 0.4)
    const margin = Math.min(cssWidth, cssHeight) * 0.14
    const cx = cssWidth * 0.5
    const cy = cssHeight * 0.5

    let desired = brush.heading
    if (brush.kind === 'vermilion') {
      desired +=
        Math.sin(brush.phase * 1.05) * 0.9 * dt +
        Math.sin(brush.phase * 0.41 + 0.8) * 0.45 * dt
      brush.speed = lerp(
        brush.speed,
        78 + Math.sin(brush.phase * 0.85) * 26,
        1 - Math.exp(-dt * 1.8),
      )
      brush.pressure = 0.66 + Math.sin(brush.phase * 1.25) * 0.2
    } else {
      brush.turnTimer -= dt
      if (brush.turnTimer <= 0) {
        const sharp = hash(elapsed * 11.3 + brush.phase) > 0.38
        desired +=
          (sharp ? 1.15 : 0.42) * (hash(brush.phase * 7.7) > 0.5 ? 1 : -1)
        brush.turnTimer = sharp
          ? 0.38 + hash(brush.phase * 2.2) * 0.28
          : 0.7 + hash(brush.phase) * 0.35
      }
      brush.speed = lerp(
        brush.speed,
        38 + Math.sin(brush.phase * 0.9) * 10,
        1 - Math.exp(-dt * 1.4),
      )
      brush.pressure = 0.5 + Math.sin(brush.phase) * 0.14
    }

    const nearEdge =
      brush.x < margin ||
      brush.x > cssWidth - margin ||
      brush.y < margin ||
      brush.y > cssHeight - margin
    if (nearEdge) desired = Math.atan2(cy - brush.y, cx - brush.x)

    const turnRate = brush.kind === 'vermilion' ? 1.55 : 4.2
    brush.heading += clamp(
      wrapAngle(desired - brush.heading),
      -turnRate * dt,
      turnRate * dt,
    )

    brush.vx = Math.cos(brush.heading) * brush.speed
    brush.vy = Math.sin(brush.heading) * brush.speed
    const prevX = brush.x
    const prevY = brush.y
    brush.x = clamp(brush.x + brush.vx * dt, 8, cssWidth - 8)
    brush.y = clamp(brush.y + brush.vy * dt, 8, cssHeight - 8)
    const movedX = brush.x - prevX
    const movedY = brush.y - prevY
    if (Math.hypot(movedX, movedY) > 0.01) {
      brush.heading = Math.atan2(movedY, movedX)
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
        (wet ? 0.82 : 0.7) * (0.75 + brush.pressure * 0.35) * bristle.length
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
          1.7 + brush.pressure * 0.8,
          1.15 + brush.pressure * 0.4,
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
      const size = 0.4 + grain * 0.65
      inkCtx.fillRect(x, y, size, size * (0.55 + grain * 0.5))
    }
  }

  const drawBrushBody = (brush: Brush) => {
    const nx = Math.cos(brush.heading)
    const ny = Math.sin(brush.heading)
    const tx = -ny
    const ty = nx
    const scale = clamp(Math.min(cssWidth, cssHeight) / 720, 0.72, 1.15)
    const handleLen = 78 * scale
    const ferruleLen = 13 * scale
    const ferruleWidth = (brush.kind === 'vermilion' ? 11.5 : 9.5) * scale
    const contactX = brush.x
    const contactY = brush.y
    const ferruleTipX = contactX - nx * 22 * scale
    const ferruleTipY = contactY - ny * 22 * scale
    const ferruleBackX = ferruleTipX - nx * ferruleLen
    const ferruleBackY = ferruleTipY - ny * ferruleLen
    const handleEndX = ferruleBackX - nx * handleLen
    const handleEndY = ferruleBackY - ny * handleLen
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
    visibleCtx.fillStyle = '#5a3a28'
    visibleCtx.beginPath()
    visibleCtx.arc(handleEndX, handleEndY, 2.5 * scale, 0, Math.PI * 2)
    visibleCtx.fill()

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
      drawStaticStroke('rgba(197, 46, 40, 0.58)', 2.1, [
        [w * 0.16, h * 0.64],
        [w * 0.3, h * 0.36],
        [w * 0.48, h * 0.32],
        [w * 0.62, h * 0.5],
        [w * 0.74, h * 0.44],
      ])
      drawStaticStroke('rgba(197, 46, 40, 0.42)', 1.4, [
        [w * 0.26, h * 0.72],
        [w * 0.4, h * 0.58],
        [w * 0.54, h * 0.67],
      ])
      drawStaticStroke('rgba(37, 35, 33, 0.66)', 1.5, [
        [w * 0.32, h * 0.26],
        [w * 0.5, h * 0.28],
        [w * 0.5, h * 0.46],
        [w * 0.68, h * 0.48],
        [w * 0.76, h * 0.38],
      ])
      brushes[0].x = w * 0.74
      brushes[0].y = h * 0.44
      brushes[0].heading = 0.12
      brushes[1].x = w * 0.76
      brushes[1].y = h * 0.38
      brushes[1].heading = -0.58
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
