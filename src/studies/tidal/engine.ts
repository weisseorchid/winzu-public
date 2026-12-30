/** Hyperbolic-paraboloid wire field. Canvas 2D, no React state per frame. */

export type TidalMode = 'structural' | 'fluid'

export interface TidalEngine {
  resize: (cssWidth: number, cssHeight: number, dpr: number) => void
  setMode: (mode: TidalMode) => void
  frame: (dt: number) => void
  drawStatic: () => void
  destroy: () => void
}

const LINE_COUNT = 45
const FLUID_STEPS = 32
const DPR_CAP = 2
const DOMAIN = 1
const K0 = 1.18
const BREATH_A = 0.34
const BREATH_OMEGA = 0.28
const WAVE_OMEGA_1 = 1.12
const WAVE_OMEGA_2 = 0.86
const WAVE_Q_1 = 2.4
const WAVE_Q_2 = 1.95
const FLUID_OMEGA = 0.98
const FLUID_Q = 2.2
const FLUID_AMP = 0.3
const YAW = 0.62
const PITCH = 0.78
const CAMERA_DIST = 3.6
const FOCAL = 3.4
const IVORY = '#f6f3ec'
const LIGHT = normalize3(-0.38, -0.46, 0.8)
const FIT_PAD = 0.12

type Vec3 = { x: number; y: number; z: number }

type CameraPoint = {
  x: number
  y: number
  depth: number
  lit: number
}

type Projected = {
  x: number
  y: number
  depth: number
  lit: number
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function normalize3(x: number, y: number, z: number): Vec3 {
  const length = Math.hypot(x, y, z) || 1
  return { x: x / length, y: y / length, z: z / length }
}

function crest(phase: number) {
  const wave = 0.5 + 0.5 * Math.sin(phase)
  return wave ** 4
}

function mixChannel(a: number, b: number, t: number) {
  return Math.round(lerp(a, b, t))
}

export function createTidalEngine(canvas: HTMLCanvasElement): TidalEngine {
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('TIDAL requires a 2D canvas context')

  let cssWidth = 1
  let cssHeight = 1
  let dpr = 1
  let ready = false
  let mode: TidalMode = 'structural'
  let elapsed = 0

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

  // #region gallery
  const curvature = (time: number) =>
    K0 + BREATH_A * Math.sin(BREATH_OMEGA * time)

  const surfaceZ = (
    x: number,
    y: number,
    time: number,
    k: number,
    fluid: boolean,
  ) => {
    const ruled = k * x * y
    if (!fluid) return ruled
    const u = (x + DOMAIN) / (2 * DOMAIN)
    const v = (y + DOMAIN) / (2 * DOMAIN)
    const envelope = 0.62 + 0.38 * (1 - 0.28 * (x * x + y * y))
    return (
      ruled +
      FLUID_AMP * envelope * Math.sin(FLUID_OMEGA * time + FLUID_Q * (u + v))
    )
  }

  const wirePhase = (family: 1 | 2, time: number, u: number) =>
    family === 1
      ? WAVE_OMEGA_1 * time + WAVE_Q_1 * u * Math.PI * 2
      : WAVE_OMEGA_2 * time + WAVE_Q_2 * u * Math.PI * 2
  // #endregion gallery

  const toCamera = (
    x: number,
    y: number,
    z: number,
    k: number,
  ): CameraPoint => {
    const cy = Math.cos(YAW)
    const sy = Math.sin(YAW)
    const x1 = x * cy - y * sy
    const y1 = x * sy + y * cy
    const cp = Math.cos(PITCH)
    const sp = Math.sin(PITCH)
    const y2 = y1 * cp - z * sp
    const z2 = y1 * sp + z * cp
    const depth = CAMERA_DIST + z2
    const persp = FOCAL / Math.max(0.4, depth)
    const nx = -k * y
    const ny = -k * x
    const nz = 1
    const normal = normalize3(nx, ny, nz)
    const lit = clamp(
      normal.x * LIGHT.x + normal.y * LIGHT.y + normal.z * LIGHT.z,
      0,
      1,
    )
    return {
      x: x1 * persp,
      y: -y2 * persp,
      depth,
      lit,
    }
  }

  const fitTransform = (points: CameraPoint[]) => {
    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    for (const point of points) {
      minX = Math.min(minX, point.x)
      maxX = Math.max(maxX, point.x)
      minY = Math.min(minY, point.y)
      maxY = Math.max(maxY, point.y)
    }
    const spanX = Math.max(0.001, maxX - minX)
    const spanY = Math.max(0.001, maxY - minY)
    const availW = cssWidth * (1 - FIT_PAD * 2)
    const availH = cssHeight * (1 - FIT_PAD * 2)
    const scale = Math.min(availW / spanX, availH / spanY)
    return {
      scale,
      offsetX: (cssWidth - spanX * scale) * 0.5 - minX * scale,
      offsetY: (cssHeight - spanY * scale) * 0.5 - minY * scale,
    }
  }

  const applyFit = (
    points: CameraPoint[],
    fit: { scale: number; offsetX: number; offsetY: number },
  ): Projected[] =>
    points.map((point) => ({
      x: point.x * fit.scale + fit.offsetX,
      y: point.y * fit.scale + fit.offsetY,
      depth: point.depth,
      lit: point.lit,
    }))

  const wireStyle = (lit: number, glow: number, near: number) => {
    const shade = 0.18 + 0.52 * lit + 0.3 * near
    const lift = glow * 0.5
    const r = mixChannel(52, 208, shade * 0.32 + lift)
    const g = mixChannel(49, 200, shade * 0.32 + lift)
    const b = mixChannel(45, 184, shade * 0.3 + lift)
    const alpha = clamp(0.34 + 0.48 * near + 0.2 * glow, 0.28, 0.94)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }

  const drawWire = (
    points: Projected[],
    glow: number,
    minDepth: number,
    maxDepth: number,
  ) => {
    if (points.length < 2) return
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const stroke = (a: Projected, b: Projected) => {
      const depth = (a.depth + b.depth) * 0.5
      const near = 1 - clamp((depth - minDepth) / (maxDepth - minDepth), 0, 1)
      const lit = (a.lit + b.lit) * 0.5
      ctx.strokeStyle = wireStyle(lit, glow, near)
      ctx.lineWidth = 0.62 + 0.3 * near + 0.2 * glow
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.stroke()
    }
    if (points.length === 2) {
      stroke(points[0], points[1])
      return
    }
    for (let i = 1; i < points.length; i += 1) {
      stroke(points[i - 1], points[i])
    }
  }

  const sampleWire = (
    family: 1 | 2,
    index: number,
    time: number,
    k: number,
    fluid: boolean,
  ) => {
    const t = index / (LINE_COUNT - 1)
    const fixed = lerp(-DOMAIN, DOMAIN, t)
    const steps = fluid ? FLUID_STEPS : 1
    const points: CameraPoint[] = []
    for (let s = 0; s <= steps; s += 1) {
      const along = lerp(-DOMAIN, DOMAIN, s / steps)
      const x = family === 1 ? fixed : along
      const y = family === 1 ? along : fixed
      const z = surfaceZ(x, y, time, k, fluid)
      points.push(toCamera(x, y, z, k))
    }
    return points
  }

  const drawScene = (time: number, still: boolean) => {
    if (!ready) return
    const k = still ? K0 : curvature(time)
    const fluid = mode === 'fluid' && !still
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = IVORY
    ctx.fillRect(0, 0, cssWidth, cssHeight)

    type WireDraw = {
      family: 1 | 2
      index: number
      depth: number
      glow: number
      camera: CameraPoint[]
    }

    const wires: WireDraw[] = []
    const cameraCloud: CameraPoint[] = []

    for (const family of [1, 2] as const) {
      for (let i = 0; i < LINE_COUNT; i += 1) {
        const camera = sampleWire(family, i, time, k, fluid)
        const mid = camera[Math.floor(camera.length / 2)]
        const u = i / (LINE_COUNT - 1)
        const phase = wirePhase(family, time, u)
        wires.push({
          family,
          index: i,
          depth: mid.depth,
          glow: still ? 0 : crest(phase),
          camera,
        })
        cameraCloud.push(...camera)
      }
    }

    const fit = fitTransform(cameraCloud)
    const fittedWires = wires.map((wire) => ({
      ...wire,
      points: applyFit(wire.camera, fit),
    }))

    let minDepth = Infinity
    let maxDepth = -Infinity
    for (const wire of fittedWires) {
      minDepth = Math.min(minDepth, wire.depth)
      maxDepth = Math.max(maxDepth, wire.depth)
    }

    fittedWires.sort((a, b) => b.depth - a.depth)
    for (const wire of fittedWires) {
      drawWire(wire.points, wire.glow, minDepth, maxDepth)
    }

    if (still) return

    const nodes: CameraPoint[] = []
    const nodeGlow: number[] = []
    for (let i = 0; i < LINE_COUNT; i += 1) {
      const u = i / (LINE_COUNT - 1)
      const x = lerp(-DOMAIN, DOMAIN, u)
      for (let j = 0; j < LINE_COUNT; j += 1) {
        const v = j / (LINE_COUNT - 1)
        const y = lerp(-DOMAIN, DOMAIN, v)
        const phi1 = wirePhase(1, time, u)
        const phi2 = wirePhase(2, time, v)
        const glow = Math.max(crest(phi1), crest(phi2)) * 0.9
        if (glow < 0.14) continue
        const z = surfaceZ(x, y, time, k, fluid)
        nodes.push(toCamera(x, y, z, k))
        nodeGlow.push(glow)
      }
    }
    if (nodes.length === 0) return
    const fittedNodes = applyFit(nodes, fit)
    for (let i = 0; i < fittedNodes.length; i += 1) {
      const point = fittedNodes[i]
      const glow = nodeGlow[i]
      const near =
        1 - clamp((point.depth - minDepth) / (maxDepth - minDepth), 0, 1)
      const radius = 0.75 + 1.2 * glow * (0.65 + 0.35 * near)
      ctx.fillStyle = `rgba(232, 214, 184, ${0.22 + 0.62 * glow})`
      ctx.beginPath()
      ctx.arc(point.x, point.y, radius, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  return {
    resize(cssW, cssH, nextDpr) {
      applySize(cssW, cssH, nextDpr)
    },
    setMode(next) {
      mode = next
    },
    frame(dt) {
      if (!ready) return
      elapsed += clamp(dt, 0.008, 0.033)
      drawScene(elapsed, false)
    },
    drawStatic() {
      elapsed = 0
      drawScene(0, true)
    },
    destroy() {
      ready = false
    },
  }
}
