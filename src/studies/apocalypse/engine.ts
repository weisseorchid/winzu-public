/** Binary field that fills, copies itself, and collapses. Canvas 2D. */

export type ApocalypsePhase =
  | 'genesis'
  | 'formation'
  | 'contagion'
  | 'singularity'
  | 'extinction'
  | 'silence'

export interface ApocalypseEngine {
  resize: (cssWidth: number, cssHeight: number, dpr: number) => void
  setReduced: (reduced: boolean) => void
  setPace: (pace: number) => void
  plant: (x: number, y: number) => void
  frame: (dt: number) => void
  drawStatic: () => void
  phase: () => ApocalypsePhase
  cycleSeconds: () => number
  destroy: () => void
}

export const APOCALYPSE_CYCLE_SECONDS = 78
export const MOTIF_LEN = 8
export const MUTATE_P = 0.08
export const DENSITY_GAIN = 0.46
export const NOISE_GAIN = 0.18
export const PULL_GAIN = 0.34
export const PHASE_GAIN = 0.22
export const BIRTH_BASE = 0.03
export const FADE_RATE = 1.15

const DPR_CAP = 2
const PAPER = '#f6f3ec'
const INK = '28, 27, 25'
const MOTIF_COUNT = 3
const ATLAS_SIZES = [0.7, 0.84, 0.96]
const ATLAS_ALPHAS = [0.28, 0.48, 0.7, 0.92]
const FONT =
  'ui-monospace, "Cascadia Code", "Segoe UI Mono", Menlo, Consolas, monospace'

const PHASE_ORDER: ApocalypsePhase[] = [
  'genesis',
  'formation',
  'contagion',
  'singularity',
  'extinction',
  'silence',
]

const PHASE_BASE = [9, 14, 16, 15, 14, 10]

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function mulberry32(seed: number) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function hash2(x: number, y: number, seed: number) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + seed
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function valueNoise(x: number, y: number, seed: number) {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const tx = x - x0
  const ty = y - y0
  const sx = tx * tx * (3 - 2 * tx)
  const sy = ty * ty * (3 - 2 * ty)
  const a = hash2(x0, y0, seed)
  const b = hash2(x0 + 1, y0, seed)
  const c = hash2(x0, y0 + 1, seed)
  const d = hash2(x0 + 1, y0 + 1, seed)
  return lerp(lerp(a, b, sx), lerp(c, d, sx), sy)
}

// #region gallery
export function birthProbability(
  density: number,
  phase: number,
  noise: number,
  pull: number,
) {
  return clamp(
    BIRTH_BASE +
      PHASE_GAIN * phase +
      DENSITY_GAIN * density +
      NOISE_GAIN * noise +
      PULL_GAIN * pull,
    0,
    0.94,
  )
}

export function mutateBit(bit: number, roll: number, chance: number) {
  return roll < chance ? 1 - bit : bit
}

export function attractorWeight(distance: number, radius: number) {
  const t = distance / Math.max(radius, 1)
  return Math.exp(-0.5 * t * t)
}

export function fieldEntropy(empty: number, zeros: number, ones: number) {
  const total = empty + zeros + ones
  if (total <= 0) return 0
  let entropy = 0
  for (const count of [empty, zeros, ones]) {
    if (count <= 0) continue
    const p = count / total
    entropy -= p * Math.log2(p)
  }
  return entropy / Math.log2(3)
}

export function fadeDigit(ink: number, decay: number) {
  return ink * (1 - decay)
}
// #endregion gallery

export function createApocalypseEngine(
  canvas: HTMLCanvasElement,
): ApocalypseEngine {
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('APOCALYPSE requires a 2D canvas context')

  const layer = document.createElement('canvas')
  const layerCtx = layer.getContext('2d', { alpha: false })
  if (!layerCtx) throw new Error('APOCALYPSE requires a 2D canvas context')

  const atlas = document.createElement('canvas')
  const atlasCtx = atlas.getContext('2d', { alpha: true })
  if (!atlasCtx) throw new Error('APOCALYPSE requires a 2D canvas context')

  let cssWidth = 1
  let cssHeight = 1
  let dpr = 1
  let ready = false
  let reduced = false
  let pace = 1
  let cell = 10
  let cols = 1
  let rows = 1
  let originX = 0
  let originY = 0
  let glyph = 8

  let live = new Uint8Array(1)
  let bit = new Uint8Array(1)
  let ink = new Uint8Array(1)
  let stack = new Uint8Array(1)
  let size = new Uint8Array(1)
  let jx = new Int8Array(1)
  let jy = new Int8Array(1)
  let dirty = new Uint8Array(1)

  let rng = mulberry32(1)
  let cycle = 0
  let seed = 1
  let cycleLength = APOCALYPSE_CYCLE_SECONDS
  let phaseIndex = 0
  let phaseAge = 0
  let phaseDurations = PHASE_BASE.slice()
  let entropy = 0
  let occupancy = 0
  let attractX = 0
  let attractY = 0
  let attractR = 80
  let motifs: number[][] = []
  let birthAcc = 0
  let copyAcc = 0
  let corruptAcc = 0
  let voidX = 0
  let voidY = 0
  let voidR = 0
  let reducedHold = 0
  let reducedFade = 1

  const mark = (i: number) => {
    dirty[i] = 1
  }

  const idx = (c: number, r: number) => r * cols + c

  const inGrid = (c: number, r: number) =>
    c >= 0 && r >= 0 && c < cols && r < rows

  const alloc = (count: number) => {
    live = new Uint8Array(count)
    bit = new Uint8Array(count)
    ink = new Uint8Array(count)
    stack = new Uint8Array(count)
    size = new Uint8Array(count)
    jx = new Int8Array(count)
    jy = new Int8Array(count)
    dirty = new Uint8Array(count)
  }

  const cellCenter = (c: number, r: number) => ({
    x: originX + (c + 0.5) * cell,
    y: originY + (r + 0.5) * cell,
  })

  const neighbourDensity = (c: number, r: number) => {
    let n = 0
    let seen = 0
    for (let dy = -2; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        if (dx === 0 && dy === 0) continue
        const nc = c + dx
        const nr = r + dy
        if (!inGrid(nc, nr)) continue
        seen += 1
        if (live[idx(nc, nr)]) n += 1
      }
    }
    return seen === 0 ? 0 : n / seen
  }

  const measure = () => {
    let empty = 0
    let zeros = 0
    let ones = 0
    const total = cols * rows
    for (let i = 0; i < total; i += 1) {
      if (!live[i]) empty += 1
      else if (bit[i] === 0) zeros += 1
      else ones += 1
    }
    occupancy = total === 0 ? 0 : 1 - empty / total
    entropy = fieldEntropy(empty, zeros, ones)
  }

  const phaseWeight = () => {
    if (phaseIndex <= 0) return 0.08
    if (phaseIndex === 1) return 0.42
    if (phaseIndex === 2) return 0.7
    if (phaseIndex === 3) return 0.92
    return 0.12
  }

  const pullAt = (c: number, r: number) => {
    if (phaseIndex < 3) return 0
    const p = cellCenter(c, r)
    return attractorWeight(Math.hypot(p.x - attractX, p.y - attractY), attractR)
  }

  const paintCell = (i: number) => {
    const c = i % cols
    const r = (i / cols) | 0
    const x = originX + c * cell
    const y = originY + r * cell
    layerCtx.fillStyle = PAPER
    layerCtx.fillRect(x - 1, y - 1, cell + 2, cell + 2)
    if (!live[i] || ink[i] < 8) return
    const sizeIndex = size[i] > 2 ? 2 : size[i]
    const alphaIndex = ink[i] > 210 ? 3 : ink[i] > 150 ? 2 : ink[i] > 90 ? 1 : 0
    const srcX = (bit[i] * ATLAS_SIZES.length + sizeIndex) * glyph * dpr
    const srcY = alphaIndex * glyph * dpr
    const src = glyph * dpr
    const copies = stack[i] < 1 ? 1 : stack[i]
    for (let s = 0; s < copies; s += 1) {
      const ox = jx[i] + (s === 0 ? 0 : ((s * 3) % 7) - 3)
      const oy = jy[i] + (s === 0 ? 0 : ((s * 5) % 7) - 3)
      layerCtx.drawImage(
        atlas,
        srcX,
        srcY,
        src,
        src,
        x + (cell - glyph) * 0.5 + ox,
        y + (cell - glyph) * 0.5 + oy,
        glyph,
        glyph,
      )
    }
  }

  const rebuildAtlas = () => {
    glyph = Math.max(7, Math.round(cell * 0.92))
    atlas.width = Math.max(1, Math.round(glyph * 6 * dpr))
    atlas.height = Math.max(1, Math.round(glyph * 4 * dpr))
    atlasCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
    atlasCtx.clearRect(0, 0, glyph * 6, glyph * 4)
    atlasCtx.textAlign = 'center'
    atlasCtx.textBaseline = 'middle'
    for (let a = 0; a < ATLAS_ALPHAS.length; a += 1) {
      for (let b = 0; b < 2; b += 1) {
        for (let s = 0; s < ATLAS_SIZES.length; s += 1) {
          const px = glyph * ATLAS_SIZES[s]
          atlasCtx.font = `500 ${px}px ${FONT}`
          atlasCtx.fillStyle = `rgba(${INK}, ${ATLAS_ALPHAS[a]})`
          atlasCtx.fillText(
            b === 0 ? '0' : '1',
            (b * 3 + s + 0.5) * glyph,
            (a + 0.52) * glyph,
          )
        }
      }
    }
  }

  const rebuildLayer = () => {
    layerCtx.setTransform(1, 0, 0, 1, 0, 0)
    layerCtx.fillStyle = PAPER
    layerCtx.fillRect(0, 0, layer.width, layer.height)
    layerCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const total = cols * rows
    for (let i = 0; i < total; i += 1) {
      paintCell(i)
      dirty[i] = 0
    }
  }

  const flushDirty = () => {
    const total = cols * rows
    for (let i = 0; i < total; i += 1) {
      if (!dirty[i]) continue
      paintCell(i)
      dirty[i] = 0
    }
  }

  const composite = () => {
    if (!ready) return
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = reduced ? reducedFade : 1
    ctx.drawImage(layer, 0, 0)
    ctx.globalAlpha = 1
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    canvas.dataset.phase = PHASE_ORDER[phaseIndex]
  }

  const occupy = (
    c: number,
    r: number,
    nextBit: number,
    nextInk: number,
    nextStack = 1,
  ) => {
    if (!inGrid(c, r)) return
    const i = idx(c, r)
    live[i] = 1
    bit[i] = nextBit & 1
    ink[i] = clamp(nextInk, 0, 255)
    stack[i] = clamp(nextStack, 1, 4)
    size[i] = (rng() * 3) | 0
    jx[i] = ((rng() * 3) | 0) - 1
    jy[i] = ((rng() * 3) | 0) - 1
    mark(i)
  }

  const clearCell = (i: number) => {
    if (!live[i] && ink[i] === 0) return
    live[i] = 0
    ink[i] = 0
    stack[i] = 0
    mark(i)
  }

  const stampMotif = (
    c: number,
    r: number,
    motif: number[],
    mutate: boolean,
  ) => {
    for (let k = 0; k < motif.length; k += 1) {
      const next = mutate ? mutateBit(motif[k], rng(), MUTATE_P) : motif[k]
      occupy(c + k, r, next, 150 + rng() * 70, 1)
    }
  }

  const plantMotif = (c: number, r: number) => {
    const motif = motifs[(rng() * motifs.length) | 0] ?? [
      0, 1, 0, 0, 1, 0, 1, 0,
    ]
    stampMotif(c - ((MOTIF_LEN / 2) | 0), r, motif, false)
    stampMotif(c - ((MOTIF_LEN / 2) | 0), r + 1, motif, true)
  }

  const makeMotifs = () => {
    motifs = []
    for (let m = 0; m < MOTIF_COUNT; m += 1) {
      const row: number[] = []
      for (let k = 0; k < MOTIF_LEN; k += 1) row.push(rng() < 0.5 ? 0 : 1)
      motifs.push(row)
    }
  }

  const jitterDurations = () => {
    let sum = 0
    phaseDurations = PHASE_BASE.map((base) => {
      const next = base * (0.88 + rng() * 0.24)
      sum += next
      return next
    })
    const scale = APOCALYPSE_CYCLE_SECONDS / sum
    phaseDurations = phaseDurations.map((value) => value * scale)
    cycleLength = phaseDurations.reduce((a, b) => a + b, 0)
  }

  const beginCycle = (nextSeed: number) => {
    seed = nextSeed >>> 0 || 1
    rng = mulberry32(seed)
    phaseIndex = 0
    phaseAge = 0
    birthAcc = 0
    copyAcc = 0
    corruptAcc = 0
    voidR = 0
    jitterDurations()
    makeMotifs()
    attractX = cssWidth * (0.38 + rng() * 0.24)
    attractY = cssHeight * (0.36 + rng() * 0.24)
    attractR = Math.min(cssWidth, cssHeight) * (0.16 + rng() * 0.08)
    voidX = attractX
    voidY = attractY
    const total = cols * rows
    for (let i = 0; i < total; i += 1) clearCell(i)
    measure()
  }

  const tryBirth = (attempts: number) => {
    const phase = phaseWeight()
    for (let n = 0; n < attempts; n += 1) {
      const c = (rng() * cols) | 0
      const r = (rng() * rows) | 0
      const i = idx(c, r)
      if (live[i]) continue
      const density = neighbourDensity(c, r)
      const noise = valueNoise(c * 0.17, r * 0.17, seed)
      const pull = pullAt(c, r)
      const p = birthProbability(density, phase, noise, pull)
      if (rng() > p) continue
      occupy(c, r, rng() < 0.5 ? 0 : 1, 90 + rng() * 110, 1)
    }
  }

  const growMotifs = () => {
    if (motifs.length === 0) return
    const motif = motifs[(rng() * motifs.length) | 0]
    const c = (rng() * Math.max(1, cols - MOTIF_LEN)) | 0
    const r = (rng() * rows) | 0
    stampMotif(c, r, motif, rng() < 0.35)
    if (phaseIndex >= 2 && r + 1 < rows) {
      stampMotif(c, r + 1, motif, true)
      if (r + 2 < rows) stampMotif(c, r + 2, motif, true)
    }
  }

  const replicate = () => {
    const r = (rng() * rows) | 0
    let start = -1
    for (let c = 0; c < cols; c += 1) {
      if (live[idx(c, r)]) {
        if (start < 0) start = c
      } else if (start >= 0) {
        if (c - start >= 4) {
          const dest = r + (rng() < 0.5 ? 1 : -1)
          if (dest >= 0 && dest < rows) {
            for (let k = start; k < c; k += 1) {
              const src = idx(k, r)
              occupy(
                k,
                dest,
                mutateBit(bit[src], rng(), MUTATE_P),
                140 + rng() * 80,
                1,
              )
            }
            const dest2 = dest + (dest > r ? 1 : -1)
            if (dest2 >= 0 && dest2 < rows && rng() < 0.55) {
              for (let k = start; k < c; k += 1) {
                occupy(
                  k,
                  dest2,
                  mutateBit(bit[idx(k, dest)], rng(), MUTATE_P),
                  140 + rng() * 80,
                  1,
                )
              }
            }
          }
        }
        start = -1
      }
    }
  }

  const collapse = (dt: number) => {
    const total = cols * rows
    const pullBoost = occupancy > 0.42 ? 1 : 0.55
    for (let i = 0; i < total; i += 1) {
      if (!live[i]) continue
      const c = i % cols
      const r = (i / cols) | 0
      const pull = pullAt(c, r)
      if (pull > 0.32) {
        stack[i] = clamp(stack[i] + (rng() < 0.22 * pullBoost ? 1 : 0), 1, 4)
        ink[i] = clamp(ink[i] + 42 * dt * pull, 0, 255)
        size[i] = 2
        mark(i)
      } else if (pull < 0.16 && rng() < 0.02 + (1 - entropy) * 0.02) {
        ink[i] = fadeDigit(ink[i], 0.12)
        if (ink[i] < 10) clearCell(i)
        else mark(i)
      }
    }
    const fills = 10 + Math.round(18 * pullBoost)
    for (let n = 0; n < fills; n += 1) {
      const c = clamp(
        ((attractX - originX) / cell + (rng() - 0.5) * 14) | 0,
        0,
        cols - 1,
      )
      const r = clamp(
        ((attractY - originY) / cell + (rng() - 0.5) * 14) | 0,
        0,
        rows - 1,
      )
      occupy(c, r, rng() < 0.5 ? 0 : 1, 230, 3 + ((rng() * 2) | 0))
    }
  }

  const corrupt = () => {
    const total = cols * rows
    const flips = Math.max(2, Math.round(total * 0.004))
    for (let n = 0; n < flips; n += 1) {
      const i = (rng() * total) | 0
      if (!live[i]) continue
      bit[i] = 1 - bit[i]
      mark(i)
    }
  }

  const extinguish = (dt: number) => {
    voidR += Math.min(cssWidth, cssHeight) * 0.34 * dt
    const total = cols * rows
    for (let i = 0; i < total; i += 1) {
      if (!live[i]) continue
      const c = i % cols
      const r = (i / cols) | 0
      const p = cellCenter(c, r)
      const d = Math.hypot(p.x - voidX, p.y - voidY)
      const edge = Math.abs(d - voidR) < cell * 3.2
      const decay = d < voidR ? 0.55 : edge ? 0.32 : 0.08 + (1 - entropy) * 0.05
      ink[i] = fadeDigit(ink[i], decay * dt * FADE_RATE)
      if (ink[i] < 12 || (edge && rng() < 0.2)) clearCell(i)
      else mark(i)
    }
  }

  const maybeAdvance = () => {
    const duration = phaseDurations[phaseIndex] ?? 8
    let readyToLeave = phaseAge >= duration
    if (phaseIndex === 1 && occupancy > 0.28 && entropy > 0.7) {
      readyToLeave = readyToLeave || phaseAge > duration * 0.72
    }
    if (phaseIndex === 2 && occupancy > 0.48) {
      readyToLeave = readyToLeave || phaseAge > duration * 0.78
    }
    if (phaseIndex === 3 && entropy < 0.62 && occupancy > 0.4) {
      readyToLeave = readyToLeave || phaseAge > duration * 0.7
    }
    if (!readyToLeave) return
    phaseAge = 0
    phaseIndex += 1
    if (phaseIndex >= PHASE_ORDER.length) {
      cycle += 1
      beginCycle((seed * 1664525 + 1013904223 + cycle * 9973) >>> 0)
    }
  }

  const simulate = (dt: number) => {
    phaseAge += dt
    const area = cols * rows
    if (phaseIndex === 0) {
      birthAcc += dt
      if (birthAcc > 0.18) {
        birthAcc = 0
        tryBirth(Math.max(2, Math.round(area * 0.004)))
      }
    } else if (phaseIndex === 1) {
      birthAcc += dt
      copyAcc += dt
      if (birthAcc > 0.08) {
        birthAcc = 0
        tryBirth(Math.max(6, Math.round(area * 0.012)))
      }
      if (copyAcc > 0.55) {
        copyAcc = 0
        growMotifs()
      }
    } else if (phaseIndex === 2) {
      birthAcc += dt
      copyAcc += dt
      if (birthAcc > 0.07) {
        birthAcc = 0
        tryBirth(Math.max(8, Math.round(area * 0.014)))
      }
      if (copyAcc > 0.28) {
        copyAcc = 0
        replicate()
        if (rng() < 0.45) growMotifs()
      }
    } else if (phaseIndex === 3) {
      birthAcc += dt
      corruptAcc += dt
      if (birthAcc > 0.06) {
        birthAcc = 0
        tryBirth(Math.max(6, Math.round(area * 0.01)))
      }
      collapse(dt)
      if (!reduced && corruptAcc > 0.42) {
        corruptAcc = 0
        corrupt()
      }
    } else if (phaseIndex === 4) {
      extinguish(dt)
    } else if (phaseIndex === 5) {
      const total = cols * rows
      for (let i = 0; i < total; i += 1) {
        if (live[i]) clearCell(i)
      }
    }
    measure()
    maybeAdvance()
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
    const span = Math.min(cssWidth, cssHeight)
    cell = clamp(Math.round(span / 52), 8, 13)
    cols = Math.max(1, Math.floor(cssWidth / cell))
    rows = Math.max(1, Math.floor(cssHeight / cell))
    originX = (cssWidth - cols * cell) * 0.5
    originY = (cssHeight - rows * cell) * 0.5
    alloc(cols * rows)
    rebuildAtlas()
    if (!ready) seed = (Math.random() * 0xffffffff) >>> 0 || 1
    beginCycle(seed)
    rebuildLayer()
    ready = true
  }

  const runUntilPhase = (target: number) => {
    let guard = 0
    while (phaseIndex !== target && guard < 4000) {
      simulate(1 / 20)
      guard += 1
    }
    rebuildLayer()
  }

  return {
    resize(cssW, cssH, nextDpr) {
      applySize(cssW, cssH, nextDpr)
      composite()
    },
    setReduced(next) {
      reduced = next
    },
    setPace(next) {
      pace = clamp(next, 0.25, 16)
    },
    plant(x, y) {
      if (!ready) return
      const c = clamp(((x - originX) / cell) | 0, 0, cols - 1)
      const r = clamp(((y - originY) / cell) | 0, 0, rows - 1)
      plantMotif(c, r)
      if (phaseIndex === 5) {
        phaseIndex = 1
        phaseAge = 0
      }
      flushDirty()
      composite()
    },
    frame(dt) {
      if (!ready) return
      const step = clamp(dt, 0.008, 0.05) * pace
      if (reduced) {
        reducedHold += step
        if (reducedFade < 1) {
          reducedFade = clamp(reducedFade + step * 3.2, 0, 1)
        } else if (reducedHold > 3.4) {
          reducedHold = 0
          reducedFade = 0.18
          const next = (phaseIndex + 1) % PHASE_ORDER.length
          if (next === 0) {
            cycle += 1
            beginCycle((seed * 1664525 + 1013904223 + cycle) >>> 0)
          } else {
            runUntilPhase(next)
          }
        }
        flushDirty()
        composite()
        return
      }
      simulate(step)
      flushDirty()
      composite()
    },
    drawStatic() {
      if (!ready) return
      runUntilPhase(2)
      reducedFade = 1
      composite()
    },
    phase() {
      return PHASE_ORDER[phaseIndex]
    },
    cycleSeconds() {
      return cycleLength
    },
    destroy() {
      ready = false
    },
  }
}
