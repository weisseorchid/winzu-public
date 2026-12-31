/** Pane of glass under tension. Canvas 2D, no React state per frame. */

export interface FractureEngine {
  resize: (cssWidth: number, cssHeight: number, dpr: number) => void
  setReduced: (reduced: boolean) => void
  press: (x: number, y: number) => void
  move: (x: number, y: number) => void
  release: () => void
  strike: (x: number, y: number, energy?: number) => void
  frame: (dt: number) => void
  drawStatic: () => void
  busy: () => boolean
  destroy: () => void
}

export const HOLD_SECONDS = 0.52
export const TAP_ENERGY = 0.22
export const HEAL_WAIT = 2.4
export const HEAL_FADE = 21.6
export const FRACTURE_CYCLE_SECONDS = HEAL_WAIT + HEAL_FADE
export const DECAY = 0.011
export const BRANCH_MIN = (15 * Math.PI) / 180
export const BRANCH_MAX = (30 * Math.PI) / 180
export const BRANCH_ENERGY = 0.42
export const IDLE_FIRST = 0.7
export const IDLE_GAP = 11

const DPR_CAP = 2
const CELL = 24
const STEP = 3.4
const AUTO_HOLD = 0.64
const E_MIN = 0.07
const SPEED0 = 460
const MAX_SEGS = 2800
const MAX_GEN = 2
const PAPER = '#f6f3ec'
const INK = 'rgba(28, 27, 25, 0.58)'
const GLEAM = 'rgba(255, 255, 255, 0.5)'

type Seg = {
  x1: number
  y1: number
  x2: number
  y2: number
  tip: number
}

type Tip = {
  id: number
  x: number
  y: number
  angle: number
  energy: number
  energy0: number
  travelled: number
  maxLen: number
  gen: number
  ring: boolean
  radial: number
  targetR: number
  endAngle: number
  originX: number
  originY: number
  alive: boolean
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

// #region gallery
export function accumulateStress(held: number, dt: number) {
  return Math.min(1, (held + dt) / HOLD_SECONDS)
}

export function radialEnergy(energy0: number, travelled: number) {
  return energy0 * Math.exp(-DECAY * travelled)
}

export function branchAngle(sign: number, spread: number) {
  return sign * lerp(BRANCH_MIN, BRANCH_MAX, clamp(spread, 0, 1))
}

export function healAlpha(elapsed: number) {
  if (elapsed < HEAL_WAIT) return 1
  return Math.max(0, 1 - (elapsed - HEAL_WAIT) / HEAL_FADE)
}
// #endregion gallery

export function hitsCrack(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
) {
  const dax = bx - ax
  const day = by - ay
  const dbx = dx - cx
  const dby = dy - cy
  const den = dax * dby - day * dbx
  if (Math.abs(den) < 1e-8) return null
  const t = ((cx - ax) * dby - (cy - ay) * dbx) / den
  const u = ((cx - ax) * day - (cy - ay) * dax) / den
  if (t < 0.04 || t > 0.98 || u < 0 || u > 1) return null
  return { x: ax + t * dax, y: ay + t * day }
}

export function createFractureEngine(
  canvas: HTMLCanvasElement,
): FractureEngine {
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('FRACTURE requires a 2D canvas context')

  const layer = document.createElement('canvas')
  const layerCtx = layer.getContext('2d', { alpha: true })
  if (!layerCtx) throw new Error('FRACTURE requires a 2D canvas context')

  let cssWidth = 1
  let cssHeight = 1
  let dpr = 1
  let ready = false
  let reduced = false
  let elapsed = 0
  let nextTip = 1
  let pressing = false
  let pressX = 0
  let pressY = 0
  let held = 0
  let lastImpact = -999
  let ringsPending = false
  let ringsAt = 0
  let impactX = 0
  let impactY = 0
  let impactEnergy = 0

  const segs: Seg[] = []
  const tips: Tip[] = []
  const grid = new Map<number, number[]>()
  const radials: { angle: number; points: { x: number; y: number }[] }[] = []

  const cellKey = (cx: number, cy: number) =>
    ((cx + 1024) << 16) | ((cy + 1024) & 0xffff)

  const cover = (seg: Seg, visit: (key: number) => void) => {
    const minX = Math.floor(Math.min(seg.x1, seg.x2) / CELL)
    const maxX = Math.floor(Math.max(seg.x1, seg.x2) / CELL)
    const minY = Math.floor(Math.min(seg.y1, seg.y2) / CELL)
    const maxY = Math.floor(Math.max(seg.y1, seg.y2) / CELL)
    for (let x = minX; x <= maxX; x += 1) {
      for (let y = minY; y <= maxY; y += 1) visit(cellKey(x, y))
    }
  }

  const insert = (index: number) => {
    cover(segs[index], (key) => {
      const bucket = grid.get(key)
      if (bucket) bucket.push(index)
      else grid.set(key, [index])
    })
  }

  const paintSeg = (seg: Seg) => {
    const dx = seg.x2 - seg.x1
    const dy = seg.y2 - seg.y1
    const len = Math.hypot(dx, dy) || 1
    const ox = (-dy / len) * 0.55
    const oy = (dx / len) * 0.55
    layerCtx.beginPath()
    layerCtx.moveTo(seg.x1, seg.y1)
    layerCtx.lineTo(seg.x2, seg.y2)
    layerCtx.strokeStyle = INK
    layerCtx.lineWidth = 0.85
    layerCtx.stroke()
    layerCtx.beginPath()
    layerCtx.moveTo(seg.x1 + ox, seg.y1 + oy)
    layerCtx.lineTo(seg.x2 + ox, seg.y2 + oy)
    layerCtx.strokeStyle = GLEAM
    layerCtx.lineWidth = 0.55
    layerCtx.stroke()
  }

  const addSeg = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    tip: number,
  ) => {
    if (segs.length >= MAX_SEGS) return
    const seg = { x1, y1, x2, y2, tip }
    segs.push(seg)
    insert(segs.length - 1)
    paintSeg(seg)
  }

  const clearCracks = () => {
    segs.length = 0
    tips.length = 0
    radials.length = 0
    grid.clear()
    ringsPending = false
    ringsAt = 0
    layerCtx.setTransform(1, 0, 0, 1, 0, 0)
    layerCtx.clearRect(0, 0, layer.width, layer.height)
    layerCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  const rebuildLayer = () => {
    layerCtx.setTransform(1, 0, 0, 1, 0, 0)
    layerCtx.clearRect(0, 0, layer.width, layer.height)
    layerCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
    layerCtx.lineCap = 'round'
    layerCtx.lineJoin = 'round'
    for (const seg of segs) paintSeg(seg)
  }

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
    const prevW = cssWidth
    const prevH = cssHeight
    cssWidth = width
    cssHeight = height
    dpr = nextPixelRatio
    canvas.width = Math.max(1, Math.round(cssWidth * dpr))
    canvas.height = Math.max(1, Math.round(cssHeight * dpr))
    canvas.style.width = `${cssWidth}px`
    canvas.style.height = `${cssHeight}px`
    layer.width = canvas.width
    layer.height = canvas.height
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    layerCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.imageSmoothingEnabled = true
    if (ready && segs.length > 0 && prevW > 1 && prevH > 1) {
      const sx = cssWidth / prevW
      const sy = cssHeight / prevH
      for (const seg of segs) {
        seg.x1 *= sx
        seg.y1 *= sy
        seg.x2 *= sx
        seg.y2 *= sy
      }
      for (const tip of tips) {
        tip.x *= sx
        tip.y *= sy
        tip.originX *= sx
        tip.originY *= sy
        tip.targetR *= (sx + sy) * 0.5
      }
      for (const radial of radials) {
        for (const point of radial.points) {
          point.x *= sx
          point.y *= sy
        }
      }
      pressX *= sx
      pressY *= sy
      impactX *= sx
      impactY *= sy
      grid.clear()
      for (let i = 0; i < segs.length; i += 1) insert(i)
    }
    rebuildLayer()
    ready = true
  }

  const hitExisting = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    tipId: number,
  ) => {
    const probe: Seg = { x1, y1, x2, y2, tip: tipId }
    let bestX = 0
    let bestY = 0
    let bestDist = Infinity
    const seen = new Set<number>()
    cover(probe, (key) => {
      const bucket = grid.get(key)
      if (!bucket) return
      for (const index of bucket) {
        if (seen.has(index)) continue
        seen.add(index)
        const other = segs[index]
        if (other.tip === tipId) continue
        const hit = hitsCrack(
          x1,
          y1,
          x2,
          y2,
          other.x1,
          other.y1,
          other.x2,
          other.y2,
        )
        if (!hit) continue
        const dist = Math.hypot(hit.x - x1, hit.y - y1)
        if (dist < 2.4 || dist >= bestDist) continue
        bestDist = dist
        bestX = hit.x
        bestY = hit.y
      }
    })
    return bestDist === Infinity ? null : { x: bestX, y: bestY }
  }

  const spawnTip = (
    x: number,
    y: number,
    angle: number,
    energy: number,
    maxLen: number,
    gen: number,
    ring: boolean,
    radial: number,
    targetR: number,
    endAngle: number,
    originX: number,
    originY: number,
  ) => {
    const tip: Tip = {
      id: nextTip,
      x,
      y,
      angle,
      energy,
      energy0: energy,
      travelled: 0,
      maxLen,
      gen,
      ring,
      radial,
      targetR,
      endAngle,
      originX,
      originY,
      alive: true,
    }
    nextTip += 1
    tips.push(tip)
    return tip
  }

  const growRings = () => {
    if (radials.length < 2) return
    const span = Math.min(cssWidth, cssHeight)
    const rings = impactEnergy > 0.7 ? 4 : impactEnergy > 0.45 ? 3 : 2
    const reach = span * (0.11 + impactEnergy * 0.36)
    for (let r = 1; r <= rings; r += 1) {
      const radius = reach * (r / (rings + 0.35))
      for (let i = 0; i < radials.length; i += 1) {
        const a = radials[i]
        const b = radials[(i + 1) % radials.length]
        const pa = pointAtRadius(a.points, impactX, impactY, radius)
        const pb = pointAtRadius(b.points, impactX, impactY, radius)
        if (!pa || !pb) continue
        const startAngle = Math.atan2(pa.y - impactY, pa.x - impactX)
        let endAngle = Math.atan2(pb.y - impactY, pb.x - impactX)
        let sweep = endAngle - startAngle
        while (sweep <= 0) sweep += Math.PI * 2
        while (sweep > Math.PI) sweep -= Math.PI * 2
        endAngle = startAngle + sweep
        const lead = startAngle + sweep * 0.08
        spawnTip(
          impactX + Math.cos(lead) * radius,
          impactY + Math.sin(lead) * radius,
          lead + Math.sign(sweep) * (Math.PI / 2),
          0.34 + impactEnergy * 0.2,
          radius * Math.abs(sweep) + 8,
          0,
          true,
          -1,
          radius,
          endAngle,
          impactX,
          impactY,
        )
      }
    }
  }

  const finishTips = () => {
    let guard = 0
    while (tips.some((tip) => tip.alive) && guard < 8000) {
      stepTips(1 / 60)
      guard += 1
    }
    if (ringsPending) {
      ringsPending = false
      growRings()
      guard = 0
      while (tips.some((tip) => tip.alive) && guard < 8000) {
        stepTips(1 / 60)
        guard += 1
      }
    }
  }

  const breakPane = (x: number, y: number, energy: number) => {
    const e = clamp(energy, TAP_ENERGY, 1)
    impactX = x
    impactY = y
    impactEnergy = e
    lastImpact = elapsed
    pressing = false
    held = 0
    radials.length = 0
    const count = 5 + Math.round(e * 7)
    const span = Math.min(cssWidth, cssHeight)
    const maxLen = span * (0.13 + e * 0.54)
    const jitter = 0.18
    for (let i = 0; i < count; i += 1) {
      const angle =
        (i / count) * Math.PI * 2 + (Math.random() - 0.5) * jitter + e * 0.05
      const radial = { angle, points: [{ x, y }] }
      radials.push(radial)
      spawnTip(
        x,
        y,
        angle,
        0.55 + e * 0.45,
        maxLen * (0.72 + Math.random() * 0.28),
        0,
        false,
        i,
        0,
        0,
        x,
        y,
      )
    }
    ringsPending = true
    ringsAt = elapsed + 0.34
    if (reduced) finishTips()
  }

  const stepTips = (dt: number) => {
    for (const tip of tips) {
      if (!tip.alive) continue
      const speed = SPEED0 * (0.22 + 0.78 * (tip.energy / tip.energy0))
      let remain = speed * dt
      while (remain > 0 && tip.alive) {
        const stride = Math.min(STEP, remain)
        remain -= stride
        if (tip.ring) {
          const current = Math.atan2(tip.y - tip.originY, tip.x - tip.originX)
          const delta = tip.endAngle - current
          if (Math.abs(delta) < 0.04) {
            tip.alive = false
            break
          }
          const stepA = Math.sign(delta) * Math.min(Math.abs(delta), 0.12)
          const radius =
            tip.targetR +
            (Math.random() - 0.5) * 1.4 +
            Math.sin(tip.travelled) * 0.4
          const nx = tip.originX + Math.cos(current + stepA) * radius
          const ny = tip.originY + Math.sin(current + stepA) * radius
          advanceTip(tip, nx, ny, stride)
        } else {
          tip.angle += (Math.random() - 0.5) * 0.11
          const nx = tip.x + Math.cos(tip.angle) * stride
          const ny = tip.y + Math.sin(tip.angle) * stride
          advanceTip(tip, nx, ny, stride)
          if (
            tip.alive &&
            tip.gen < MAX_GEN &&
            tip.energy > BRANCH_ENERGY &&
            tip.travelled > 16 &&
            Math.random() < 0.05
          ) {
            const sign = Math.random() < 0.5 ? -1 : 1
            spawnTip(
              tip.x,
              tip.y,
              tip.angle + branchAngle(sign, Math.random()),
              tip.energy * 0.62,
              tip.maxLen * 0.55,
              tip.gen + 1,
              false,
              -1,
              0,
              0,
              tip.originX,
              tip.originY,
            )
            tip.energy *= 0.86
            tip.energy0 = Math.max(tip.energy0, tip.energy)
          }
        }
      }
    }
    if (
      ringsPending &&
      (elapsed >= ringsAt || tips.every((tip) => !tip.alive || tip.ring))
    ) {
      ringsPending = false
      growRings()
    }
  }

  const advanceTip = (tip: Tip, nx: number, ny: number, stride: number) => {
    if (nx < -4 || ny < -4 || nx > cssWidth + 4 || ny > cssHeight + 4) {
      tip.alive = false
      return
    }
    const hit = hitExisting(tip.x, tip.y, nx, ny, tip.id)
    const x2 = hit ? hit.x : nx
    const y2 = hit ? hit.y : ny
    addSeg(tip.x, tip.y, x2, y2, tip.id)
    if (!tip.ring && tip.radial >= 0) {
      radials[tip.radial]?.points.push({ x: x2, y: y2 })
    }
    tip.x = x2
    tip.y = y2
    tip.travelled += stride
    tip.energy = radialEnergy(tip.energy0, tip.travelled)
    if (hit || tip.energy < E_MIN || tip.travelled >= tip.maxLen) {
      tip.alive = false
    }
  }

  const drawPane = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = PAPER
    ctx.fillRect(0, 0, cssWidth, cssHeight)
    const glass = ctx.createLinearGradient(0, 0, cssWidth, cssHeight)
    glass.addColorStop(0, 'rgba(255,255,255,0.2)')
    glass.addColorStop(0.45, 'rgba(255,255,255,0)')
    glass.addColorStop(1, 'rgba(28,27,25,0.045)')
    ctx.fillStyle = glass
    ctx.fillRect(0, 0, cssWidth, cssHeight)
    ctx.strokeStyle = 'rgba(28,27,25,0.08)'
    ctx.lineWidth = 1
    ctx.strokeRect(0.5, 0.5, cssWidth - 1, cssHeight - 1)
  }

  const drawStress = () => {
    if (!pressing) return
    const stress = accumulateStress(held, 0)
    const radius = 7 + stress * 24
    ctx.beginPath()
    ctx.arc(pressX, pressY, radius, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(28, 27, 25, ${0.07 + stress * 0.16})`
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(pressX, pressY, radius * 0.42, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.18 + stress * 0.22})`
    ctx.stroke()
  }

  const composite = () => {
    if (!ready) return
    drawPane()
    const alpha = segs.length === 0 ? 0 : healAlpha(elapsed - lastImpact)
    if (alpha > 0) {
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalAlpha = alpha
      ctx.drawImage(layer, 0, 0)
      ctx.restore()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    drawStress()
  }

  const maybeHeal = () => {
    if (segs.length === 0) return
    if (tips.some((tip) => tip.alive) || ringsPending) return
    if (healAlpha(elapsed - lastImpact) > 0) return
    clearCracks()
  }

  return {
    resize(cssW, cssH, nextDpr) {
      applySize(cssW, cssH, nextDpr)
      composite()
    },
    setReduced(next) {
      reduced = next
    },
    press(x, y) {
      pressing = true
      pressX = x
      pressY = y
      held = 0
      if (segs.length > 0 && healAlpha(elapsed - lastImpact) < 1) {
        lastImpact = elapsed
      }
    },
    move(x, y) {
      if (!pressing) return
      pressX = x
      pressY = y
    },
    release() {
      if (!pressing) return
      const energy = TAP_ENERGY + (1 - TAP_ENERGY) * accumulateStress(held, 0)
      breakPane(pressX, pressY, energy)
    },
    strike(x, y, energy = 0.72) {
      breakPane(x, y, energy)
    },
    frame(dt) {
      if (!ready) return
      const step = clamp(dt, 0.008, 0.05)
      elapsed += step
      if (pressing) {
        held += step
        if (held >= AUTO_HOLD) {
          breakPane(pressX, pressY, 1)
        }
      }
      if (!reduced) stepTips(step)
      maybeHeal()
      composite()
    },
    drawStatic() {
      if (!ready) return
      if (segs.length === 0 && !pressing) {
        breakPane(cssWidth * 0.5, cssHeight * 0.48, 0.7)
      } else if (tips.some((tip) => tip.alive) || ringsPending) {
        finishTips()
      }
      composite()
    },
    busy() {
      if (!ready) return false
      if (pressing) return true
      if (tips.some((tip) => tip.alive) || ringsPending) return true
      return segs.length > 0
    },
    destroy() {
      ready = false
      clearCracks()
    },
  }
}

function pointAtRadius(
  points: { x: number; y: number }[],
  ox: number,
  oy: number,
  radius: number,
) {
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1]
    const b = points[i]
    const ra = Math.hypot(a.x - ox, a.y - oy)
    const rb = Math.hypot(b.x - ox, b.y - oy)
    if ((ra - radius) * (rb - radius) > 0) continue
    const t = Math.abs(rb - ra) < 1e-6 ? 0 : (radius - ra) / (rb - ra)
    return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) }
  }
  const last = points[points.length - 1]
  if (!last) return null
  if (Math.hypot(last.x - ox, last.y - oy) + 6 < radius) return null
  return last
}
