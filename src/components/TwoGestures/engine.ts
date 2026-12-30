/** Autonomous two-brush ink simulation. No pointer input. Brushes stay invisible. */

const VERMILION = '#C52E28'
const CHARCOAL = '#252321'

const BRISTLE_COUNT = 44
const DPR_CAP = 2
const FADE_EVERY = 2
const FADE_ALPHA = 0.017
const GHOST_SCRUB_EVERY = 90
const GHOST_ALPHA_CUTOFF = 12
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
  paintTravel: number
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
  tilt: number
  speed: number
  pressure: number
  ink: number
  turnTimer: number
  phase: number
  paintTravel: number
  bristles: Bristle[]
}

interface Compass {
  x: number
  y: number
  vx: number
  vy: number
  phase: number
}

interface Point {
  x: number
  y: number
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
    const jitter = (hash(i * 7.3 + (kind === 'charcoal' ? 2 : 0)) - 0.5) * 0.05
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
      paintTravel: 0,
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
    tilt: 0.4,
    speed: kind === 'vermilion' ? 86 : 48,
    pressure: 0.72,
    ink: 1,
    turnTimer: 0.4,
    phase: kind === 'vermilion' ? 0.15 : 1.9,
    paintTravel: 0,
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

  const paintScale = () =>
    clamp(Math.min(cssWidth, cssHeight) / 720, 0.78, 1.28) * 1.55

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
      brush.paintTravel = 0
      placeTip(brush)
      settleBristles(brush)
    }
  }

  const bristleSpread = (brush: Brush) => {
    const wet = brush.kind === 'vermilion'
    const base = (wet ? 22 : 12.2) * paintScale()
    const press = 0.78 + brush.pressure * 0.34
    const slow = 1 / (1 + brush.speed / (wet ? 140 : 90))
    return base * press * (0.86 + 0.14 * slow)
  }

  const packedAcross = (across: number, wet: boolean) => {
    const sign = across < 0 ? -1 : 1
    return sign * Math.abs(across) ** (wet ? 1.48 : 1.22)
  }

  const tipTarget = (brush: Brush, bristle: Bristle) => {
    const nx = Math.cos(brush.heading)
    const ny = Math.sin(brush.heading)
    const tx = -ny
    const ty = nx
    const spread = bristleSpread(brush)
    const across = packedAcross(bristle.across, brush.kind === 'vermilion')
    const outer = Math.abs(bristle.across)
    const drag =
      (brush.kind === 'vermilion' ? 6.2 : 4.8) *
      bristle.length *
      paintScale() *
      (0.55 + outer * 0.7)
    const bend =
      Math.sin(elapsed * 6.5 + bristle.seed * 14) *
      (brush.kind === 'vermilion' ? 0.42 : 0.24)
    const fray =
      (bristle.seed - 0.5) *
      (brush.kind === 'vermilion' ? 1.6 : 2.2) *
      paintScale() *
      outer
    return {
      x: brush.x + tx * (across * spread + bend) - nx * drag + tx * fray,
      y: brush.y + ty * (across * spread + bend) - ny * drag + ty * fray,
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
      bristle.paintTravel = 0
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
      brush.pressure =
        0.58 + Math.sin(brush.phase * 1.25) * 0.16 + (1 - brush.tilt) * 0.12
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
      brush.pressure =
        0.46 + Math.sin(brush.phase) * 0.1 + (1 - brush.tilt) * 0.1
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
    brush.paintTravel += brush.speed * dt

    const deplete = brush.kind === 'vermilion' ? 0.035 : 0.055
    brush.ink = clamp(brush.ink - deplete * dt, 0.12, 1)
    if (brush.ink < 0.28) brush.ink = clamp(brush.ink + dt * 0.22, 0, 1)
  }

  const stepBristles = (brush: Brush, dt: number) => {
    const wet = brush.kind === 'vermilion'
    const stiffness = wet ? 92 : 118
    const damping = wet ? 14 : 17
    const friction = wet ? 0.16 : 0.26

    for (const bristle of brush.bristles) {
      bristle.px = bristle.x
      bristle.py = bristle.y
      const target = tipTarget(brush, bristle)
      const outer = Math.abs(bristle.across)
      const hairStiffness = stiffness * (1 - outer * 0.12)
      const ax = (target.x - bristle.x) * hairStiffness - bristle.vx * damping
      const ay = (target.y - bristle.y) * hairStiffness - bristle.vy * damping
      bristle.vx = (bristle.vx + ax * dt) * (1 - friction * dt * 6)
      bristle.vy = (bristle.vy + ay * dt) * (1 - friction * dt * 6)
      bristle.x += bristle.vx * dt
      bristle.y += bristle.vy * dt

      const load = brush.ink * (0.62 + brush.pressure * 0.38)
      const drain = wet ? 0.08 : 0.14
      bristle.ink = clamp(bristle.ink - drain * dt + 0.1 * dt, 0.08, load)
    }
  }

  const stampBrush = (brush: Brush) => {
    const rgb = brush.kind === 'vermilion' ? VERMILION_RGB : CHARCOAL_RGB
    const wet = brush.kind === 'vermilion'
    const scale = paintScale()
    const fast = brush.speed > (wet ? 92 : 58)
    if (brush.paintTravel < 26 * scale) return
    if (brush.speed < 10) {
      for (const bristle of brush.bristles) bristle.paintTravel = 0
      return
    }

    inkCtx.lineCap = 'butt'
    inkCtx.lineJoin = 'round'

    for (const bristle of brush.bristles) {
      const dx = bristle.x - bristle.px
      const dy = bristle.y - bristle.py
      const dist = Math.hypot(dx, dy)
      if (dist < 0.45) {
        bristle.paintTravel = 0
        continue
      }
      if (dist < 0.7) continue
      if (dist > 42 * scale) {
        bristle.paintTravel = 0
        continue
      }
      bristle.paintTravel += dist
      if (bristle.paintTravel < (wet ? 12 : 9) * scale) continue

      const outer = Math.abs(bristle.across)
      const core = 1 - smoothstep((outer - 0.18) / 0.62)
      const edge = smoothstep((outer - 0.34) / 0.5)
      const along = Math.floor(
        brush.paintTravel / ((wet ? 16 : 11) * scale) + bristle.seed * 8,
      )
      const gap = hash(bristle.seed * 53 + along * 3.1 + brush.phase * 0.17)
      const skipChance =
        (wet ? 0.004 : 0.02) * (1 - core) +
        edge * (wet ? 0.2 + (fast ? 0.22 : 0.08) : 0.32 + (fast ? 0.2 : 0.1)) +
        (1 - core) * (wet ? 0.03 : 0.08)
      if (gap < skipChance) continue
      if (!wet && bristle.ink < 0.3 && edge > 0.28 && gap < 0.7) continue
      if (!wet && brush.ink < 0.32 && outer > 0.45 && gap < 0.55) continue

      // #region gallery
      const shade = wet
        ? 0.96 + bristle.seed * 0.04
        : 0.92 + bristle.seed * 0.08
      const alpha =
        (wet ? 0.94 : 0.9) *
        Math.max(bristle.ink, wet ? 0.82 : 0.7) *
        (0.72 + core * 0.28)
      inkCtx.strokeStyle = `rgba(${Math.round(rgb[0] * shade)}, ${Math.round(rgb[1] * shade)}, ${Math.round(rgb[2] * shade)}, ${alpha})`
      inkCtx.lineWidth = Math.max(
        0.7,
        (wet ? 1.72 : 1.08) *
          (0.86 + brush.pressure * 0.2) *
          bristle.length *
          scale *
          (0.52 + core * 0.92) *
          (0.9 + bristle.seed * 0.18),
      )
      inkCtx.beginPath()
      inkCtx.moveTo(bristle.px, bristle.py)
      inkCtx.lineTo(bristle.x, bristle.y)
      inkCtx.stroke()
      // #endregion gallery
    }
  }

  const composite = () => {
    visibleCtx.save()
    visibleCtx.setTransform(1, 0, 0, 1, 0, 0)
    visibleCtx.clearRect(0, 0, pixelWidth, pixelHeight)
    visibleCtx.drawImage(ink, 0, 0)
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
      const endHold =
        (0.78 + 0.22 * smoothstep(t / 0.08)) *
        (1 - 0.08 * smoothstep((t - 0.9) / 0.1))
      const width = maxWidth * (0.7 + 0.3 * envelope) * endHold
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
    const filaments = dry ? 36 : 46
    for (let f = 0; f < filaments; f += 1) {
      const rawAcross =
        ((f + hash(f * 3.7 + (dry ? 1.4 : 0.2)) * 0.9) / filaments - 0.5) * 1.96
      const across =
        Math.sign(rawAcross) * Math.abs(rawAcross) ** (dry ? 1.18 : 1.4)
      const outer = Math.abs(rawAcross)
      const core = 1 - smoothstep((outer - 0.16) / 0.58)
      const hairStart =
        hash(f * 5.7 + (dry ? 2.2 : 0.4)) * (dry ? 0.04 : 0.03) +
        outer * (dry ? 0.018 : 0.012)
      const hairEnd =
        0.96 +
        hash(f * 8.3 + (dry ? 1.6 : 0.9)) * 0.04 -
        outer * (dry ? 0.018 : 0.01)
      const shade = dry
        ? 0.94 + hash(f * 2.4) * 0.06
        : 0.96 + hash(f * 2.4) * 0.04
      inkCtx.strokeStyle = dry
        ? `rgba(${Math.round(37 * shade)}, ${Math.round(35 * shade)}, ${Math.round(33 * shade)}, ${0.78 + core * 0.2})`
        : `rgba(${Math.round(197 * shade)}, ${Math.round(46 * shade)}, ${Math.round(40 * shade)}, ${0.86 + core * 0.12})`
      inkCtx.lineWidth =
        (dry ? 1.02 : 1.28) *
        paintScale() *
        (0.58 + core * 0.72) *
        (0.86 + hash(f * 4.9) * 0.28)
      inkCtx.beginPath()
      let drawing = false
      for (let i = 0; i < points.length; i += 1) {
        const t = i / (points.length - 1)
        const spread = 0.92 + 0.08 * Math.sin(Math.PI * t)
        const x = lerp(left[i].x, right[i].x, 0.5 + across * 0.48 * spread)
        const y = lerp(left[i].y, right[i].y, 0.5 + across * 0.48 * spread)
        const edge = smoothstep((outer - 0.38) / 0.5)
        const tipFray =
          t > 0.9 &&
          hash(f * 4.4 + Math.floor(i / 2) + (dry ? 1.8 : 0.3)) <
            0.16 + outer * 0.4
        const gap =
          t < hairStart ||
          t > hairEnd ||
          tipFray ||
          (dry
            ? hash(f * 9.1 + Math.floor(i / 3) * 1.7 + f) <
              0.03 * (1 - core) + edge * (0.32 + outer * 0.26)
            : hash(f * 6.4 + Math.floor(i / 4) * 2.1 + f) <
              0.015 * (1 - core) + edge * 0.34)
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
      const sweepPoints = (samples: Array<[number, number]>, steps: number) => {
        const points: Array<[number, number]> = []
        for (let i = 0; i <= steps; i += 1) {
          const t = i / steps
          const scaled = t * (samples.length - 1)
          const index = Math.min(samples.length - 2, Math.floor(scaled))
          const local = scaled - index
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
        54 * paintScale(),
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
        ),
        false,
      )
      drawStaticRibbon(
        30 * paintScale(),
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
        ),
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
