export type ApocalypsePhase =
  'seeding' | 'clusters' | 'competition' | 'saturation' | 'collapse' | 'silence'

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

export const APOCALYPSE_CYCLE_SECONDS = 126
export const MUTATE_P = 0.07
export const FILL_LIMIT = 0.95
export const ENTROPY_LIMIT = 0.92
export const FLICKER_HZ = 2.2
export const SEQ_MIN = 4
export const SEQ_MAX = 12

const DPR_CAP = 2
const PAPER = '#f6f3ec'
const INK = '28, 27, 25'
const FONT =
  'ui-monospace, "Cascadia Code", "Segoe UI Mono", Menlo, Consolas, monospace'
const SCALES = [1, 2, 4]
const ALPHAS = [0.38, 0.56, 0.74, 0.92]
const SEED_COUNT = 6
const SILENCE_SECONDS = 7
const COLLAPSE_SECONDS = 22
const SATURATION_HOLD = 8
const REPLICA_EVERY = 2.15

type Seq = {
  lineage: number
  bits: number[]
  scale: number
  c: number
  r: number
  wait: number
  energy: number
  alive: boolean
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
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

// #region gallery
export function replicaOffset(span: number, roll: number) {
  return Math.round((roll * 2 - 1) * span)
}

export function mutateBit(bit: number, roll: number, chance: number) {
  return roll < chance ? 1 - bit : bit
}

export function saturationReady(fill: number, entropy: number) {
  return fill >= FILL_LIMIT || (fill >= 0.78 && entropy >= ENTROPY_LIMIT)
}

export function fieldEntropy(zeros: number, ones: number) {
  const total = zeros + ones
  if (total <= 0) return 0
  let entropy = 0
  for (const count of [zeros, ones]) {
    if (count <= 0) continue
    const p = count / total
    entropy -= p * Math.log2(p)
  }
  return entropy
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
  let cell = 16
  let cols = 1
  let rows = 1
  let originX = 0
  let originY = 0

  let owner = new Uint16Array(1)
  let bit = new Uint8Array(1)
  let ink = new Uint8Array(1)
  let scaleOf = new Uint8Array(1)
  let born = new Uint16Array(1)
  let originOf = new Uint32Array(1)
  let dirty = new Uint8Array(1)
  let contested = new Uint8Array(1)
  let blocked = new Uint8Array(1)

  let rng = mulberry32(1)
  let seed = 1
  let cycle = 0
  let elapsed = 0
  let phase: ApocalypsePhase = 'seeding'
  let phaseAge = 0
  let fill = 0
  let entropy = 0
  let nextLineage = 1
  let replicaAcc = 0
  let flickerAcc = 0
  let collapseAcc = 0
  let reducedHold = 0
  let reducedFade = 1
  let writable = 1
  const seqs: Seq[] = []

  const idx = (c: number, r: number) => r * cols + c
  const inGrid = (c: number, r: number) =>
    c >= 0 && r >= 0 && c < cols && r < rows

  const alloc = (count: number) => {
    owner = new Uint16Array(count)
    bit = new Uint8Array(count)
    ink = new Uint8Array(count)
    scaleOf = new Uint8Array(count)
    born = new Uint16Array(count)
    originOf = new Uint32Array(count)
    dirty = new Uint8Array(count)
    contested = new Uint8Array(count)
    blocked = new Uint8Array(count)
    for (let i = 0; i < count; i += 1) originOf[i] = i
  }

  const glyphSize = (scale: number) => cell * SCALES[scale]

  const markGlyph = (origin: number) => {
    const scale = scaleOf[origin]
    const span = SCALES[scale] ?? 1
    const c0 = origin % cols
    const r0 = (origin / cols) | 0
    for (let dy = 0; dy < span; dy += 1) {
      for (let dx = 0; dx < span; dx += 1) {
        if (!inGrid(c0 + dx, r0 + dy)) continue
        dirty[idx(c0 + dx, r0 + dy)] = 1
      }
    }
  }

  const clearGlyphPixels = (origin: number) => {
    const scale = scaleOf[origin]
    const g = atlasGlyph(scale)
    const c0 = origin % cols
    const r0 = (origin / cols) | 0
    const x = originX + c0 * cell
    const y = originY + r0 * cell
    layerCtx.fillStyle = PAPER
    layerCtx.fillRect(x, y, g, g)
  }

  const clearGlyph = (origin: number) => {
    if (origin >= cols * rows) return
    clearGlyphPixels(origin)
    const scale = scaleOf[origin]
    const span = SCALES[scale] ?? 1
    const c0 = origin % cols
    const r0 = (origin / cols) | 0
    for (let dy = 0; dy < span; dy += 1) {
      for (let dx = 0; dx < span; dx += 1) {
        if (!inGrid(c0 + dx, r0 + dy)) continue
        const i = idx(c0 + dx, r0 + dy)
        if (originOf[i] !== origin) continue
        owner[i] = 0
        ink[i] = 0
        contested[i] = 0
        scaleOf[i] = 0
        originOf[i] = i
        dirty[i] = 1
      }
    }
    dirty[origin] = 1
  }

  const writeGlyph = (
    lineage: number,
    scale: number,
    c: number,
    r: number,
    value: number,
    inkValue: number,
    bornAt: number,
  ) => {
    const span = SCALES[scale]
    const origin = idx(c, r)
    const victims = new Set<number>()
    for (let dy = 0; dy < span; dy += 1) {
      for (let dx = 0; dx < span; dx += 1) {
        const i = idx(c + dx, r + dy)
        if (owner[i]) victims.add(originOf[i])
      }
    }
    for (const victim of victims) clearGlyph(victim)
    for (let dy = 0; dy < span; dy += 1) {
      for (let dx = 0; dx < span; dx += 1) {
        const i = idx(c + dx, r + dy)
        owner[i] = lineage
        bit[i] = value
        ink[i] = inkValue
        scaleOf[i] = scale
        born[i] = bornAt
        originOf[i] = origin
        contested[i] = 0
        dirty[i] = 1
      }
    }
  }

  const runFits = (
    c: number,
    r: number,
    scale: number,
    len: number,
    lineage: number,
    allowRival: boolean,
  ) => {
    const span = SCALES[scale]
    if (c % span !== 0 || r % span !== 0) return false
    if (c < 0 || r < 0 || c + len * span > cols || r + span > rows) return false
    for (let k = 0; k < len; k += 1) {
      const c0 = c + k * span
      for (let dy = 0; dy < span; dy += 1) {
        for (let dx = 0; dx < span; dx += 1) {
          const i = idx(c0 + dx, r + dy)
          if (blocked[i]) return false
          if (!owner[i]) continue
          if (owner[i] === lineage) return false
          if (!allowRival) return false
        }
      }
    }
    return true
  }

  const lineagePower = (lineage: number, c: number, r: number) => {
    let n = 0
    for (let dy = -3; dy <= 3; dy += 1) {
      for (let dx = -3; dx <= 3; dx += 1) {
        const nc = c + dx
        const nr = r + dy
        if (!inGrid(nc, nr)) continue
        if (owner[idx(nc, nr)] === lineage) n += 1
      }
    }
    return n
  }

  const makeBits = (len: number) => {
    const bits: number[] = []
    for (let i = 0; i < len; i += 1) bits.push(rng() < 0.5 ? 0 : 1)
    return bits
  }

  const copyBits = (bits: number[]) => {
    const next = bits.map((value) => mutateBit(value, rng(), MUTATE_P))
    if (rng() < 0.1 && next.length < SEQ_MAX) next.push(rng() < 0.5 ? 0 : 1)
    if (rng() < 0.05 && next.length > SEQ_MIN) next.pop()
    return next
  }

  const occupy = (seq: Seq, force: boolean) => {
    if (
      !runFits(seq.c, seq.r, seq.scale, seq.bits.length, seq.lineage, force)
    ) {
      return false
    }
    const span = SCALES[seq.scale]
    const bornAt = Math.min(65535, Math.round(elapsed * 10))
    for (let k = 0; k < seq.bits.length; k += 1) {
      writeGlyph(
        seq.lineage,
        seq.scale,
        seq.c + k * span,
        seq.r,
        seq.bits[k],
        168 + ((rng() * 70) | 0),
        bornAt,
      )
    }
    return true
  }

  const spawn = (
    lineage: number,
    bits: number[],
    scale: number,
    c: number,
    r: number,
    force = false,
  ) => {
    const seq: Seq = {
      lineage,
      bits,
      scale,
      c,
      r,
      wait: 3.2 + rng() * 2.6,
      energy: 1,
      alive: true,
    }
    if (!occupy(seq, force)) return null
    seqs.push(seq)
    return seq
  }

  const snap = (value: number, span: number) => Math.floor(value / span) * span

  const seedAt = (c: number, r: number, lineage?: number) => {
    const scale = rng() < 0.12 ? 2 : rng() < 0.38 ? 1 : 0
    const span = SCALES[scale]
    const len = SEQ_MIN + ((rng() * (SEQ_MAX - SEQ_MIN + 1)) | 0)
    const sc = snap(clamp(c, 0, Math.max(0, cols - len * span)), span)
    const sr = snap(clamp(r, 0, Math.max(0, rows - span)), span)
    return spawn(lineage ?? nextLineage++, makeBits(len), scale, sc, sr)
  }

  const measure = () => {
    let live = 0
    let zeros = 0
    let ones = 0
    const total = cols * rows
    for (let i = 0; i < total; i += 1) {
      if (blocked[i] || !owner[i]) continue
      live += 1
      if (bit[i]) ones += 1
      else zeros += 1
    }
    fill = writable === 0 ? 0 : live / writable
    entropy = fieldEntropy(zeros, ones)
  }

  const rivalAt = (c: number, r: number, scale: number, len: number) => {
    const span = SCALES[scale]
    const votes = new Map<number, number>()
    for (let k = 0; k < len; k += 1) {
      const i = idx(clamp(c + k * span, 0, cols - 1), clamp(r, 0, rows - 1))
      const lineage = owner[i]
      if (!lineage) continue
      votes.set(lineage, (votes.get(lineage) ?? 0) + 1)
    }
    let best = 0
    let count = 0
    for (const [lineage, n] of votes) {
      if (n > count) {
        best = lineage
        count = n
      }
    }
    return best
  }

  const placeNear = (seq: Seq, scale: number, bits: number[]) => {
    const span = SCALES[scale]
    const parentSpan = SCALES[seq.scale]
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]
    for (let attempt = 0; attempt < 16; attempt += 1) {
      const dir = dirs[(rng() * dirs.length) | 0]
      const along = replicaOffset(span, rng())
      const across = replicaOffset(span, rng())
      let c = seq.c
      let r = seq.r
      if (dir[0] !== 0) {
        c =
          seq.c +
          dir[0] * (seq.bits.length * parentSpan + (rng() < 0.45 ? 0 : span))
        r = seq.r + across
      } else {
        c = seq.c + along
        r = seq.r + dir[1] * (parentSpan + (rng() < 0.35 ? 0 : span))
      }
      c = snap(c, span)
      r = snap(r, span)
      if (runFits(c, r, scale, bits.length, seq.lineage, false)) {
        return { c, r }
      }
    }
    return null
  }

  const tryReplica = (seq: Seq) => {
    let scale = seq.scale
    let bits = copyBits(seq.bits)
    if (rng() < 0.14 && scale < 2 && fill < 0.72) scale += 1
    else if (rng() < 0.16 && bits.length <= 6) {
      bits = bits.concat(copyBits(seq.bits)).slice(0, SEQ_MAX)
    }
    if (fill > 0.62 && scale > 0 && rng() < 0.55) scale = 0

    const spot = placeNear(seq, scale, bits)
    if (spot) {
      spawn(seq.lineage, bits, scale, spot.c, spot.r)
      seq.energy = Math.min(1, seq.energy + 0.1)
      return
    }

    const span = SCALES[seq.scale]
    const probeC = snap(seq.c + replicaOffset(span * 3, rng()), span)
    const probeR = snap(seq.r + replicaOffset(span * 3, rng()), span)
    const rival = rivalAt(probeC, probeR, seq.scale, seq.bits.length)
    if (rival && rival !== seq.lineage) {
      const mine = lineagePower(seq.lineage, seq.c, seq.r)
      const theirs = lineagePower(rival, probeC, probeR)
      const mark = idx(clamp(probeC, 0, cols - 1), clamp(probeR, 0, rows - 1))
      contested[mark] = 1
      dirty[mark] = 1
      if (mine > theirs) {
        spawn(
          seq.lineage,
          copyBits(seq.bits),
          seq.scale,
          snap(probeC, span),
          snap(probeR, span),
          true,
        )
      }
    }
    seq.energy -= 0.02
  }

  const starve = () => {
    for (const seq of seqs) {
      if (!seq.alive || seq.energy >= 0.16) continue
      const span = SCALES[seq.scale]
      for (let k = 0; k < seq.bits.length; k += 1) {
        const c = seq.c + k * span
        if (!inGrid(c, seq.r)) continue
        const origin = idx(c, seq.r)
        if (owner[origin] !== seq.lineage) continue
        ink[origin] = fadeDigit(ink[origin], 0.35)
        markGlyph(origin)
        if (ink[origin] < 18) clearGlyph(origin)
      }
      seq.alive = false
    }
  }

  const flicker = () => {
    const total = cols * rows
    for (let i = 0; i < total; i += 1) {
      if (!contested[i] || !owner[i]) continue
      const origin = originOf[i]
      bit[origin] = mutateBit(bit[origin], rng(), 0.5)
      ink[origin] = 130 + ((rng() * 70) | 0)
      const span = SCALES[scaleOf[origin]]
      const c0 = origin % cols
      const r0 = (origin / cols) | 0
      for (let dy = 0; dy < span; dy += 1) {
        for (let dx = 0; dx < span; dx += 1) {
          if (!inGrid(c0 + dx, r0 + dy)) continue
          const cellIndex = idx(c0 + dx, r0 + dy)
          bit[cellIndex] = bit[origin]
          ink[cellIndex] = ink[origin]
        }
      }
      markGlyph(origin)
    }
  }

  const liveOrigins = () => {
    const origins: number[] = []
    const total = cols * rows
    for (let i = 0; i < total; i += 1) {
      if (owner[i] && originOf[i] === i) origins.push(i)
    }
    return origins
  }

  const touchesEmpty = (origin: number) => {
    const span = SCALES[scaleOf[origin]]
    const c0 = origin % cols
    const r0 = (origin / cols) | 0
    for (let dy = -1; dy <= span; dy += 1) {
      for (let dx = -1; dx <= span; dx += 1) {
        const c = c0 + dx
        const r = r0 + dy
        if (!inGrid(c, r)) return true
        if (!owner[idx(c, r)]) return true
      }
    }
    return false
  }

  const fillGaps = () => {
    let placed = 0
    const start = (rng() * Math.max(1, cols * rows)) | 0
    const total = cols * rows
    for (let n = 0; n < total && placed < 8; n += 1) {
      const i = (start + n * 17) % total
      const c = i % cols
      const r = (i / cols) | 0
      const parent = seqs[(rng() * Math.max(1, seqs.length)) | 0]
      const lineage = parent?.lineage ?? nextLineage++
      if (!runFits(c, r, 0, SEQ_MIN, lineage, false)) continue
      let len = SEQ_MIN
      while (
        len < SEQ_MAX &&
        runFits(c, r, 0, len + 1, lineage, false) &&
        rng() < 0.5
      ) {
        len += 1
      }
      const bits = parent ? copyBits(parent.bits).slice(0, len) : makeBits(len)
      while (bits.length < len) bits.push(rng() < 0.5 ? 0 : 1)
      if (spawn(lineage, bits.slice(0, len), 0, c, r)) placed += 1
    }
    if (placed > 0) return
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const i = idx(c, r)
        if (blocked[i] || owner[i]) continue
        const left = c > 0 ? idx(c - 1, r) : -1
        const right = c + 1 < cols ? idx(c + 1, r) : -1
        const donor =
          left >= 0 && owner[left]
            ? left
            : right >= 0 && owner[right]
              ? right
              : -1
        if (donor < 0) continue
        writeGlyph(
          owner[donor],
          0,
          c,
          r,
          mutateBit(bit[donor], rng(), MUTATE_P),
          150 + ((rng() * 60) | 0),
          born[donor],
        )
      }
    }
  }

  const collapseStep = () => {
    const origins = liveOrigins()
    if (origins.length === 0) return
    let oldest = 65535
    let holes = false
    for (const origin of origins) {
      if (born[origin] < oldest) oldest = born[origin]
      if (!holes && touchesEmpty(origin)) holes = true
    }
    const frontier = origins.filter((origin) =>
      holes ? touchesEmpty(origin) : born[origin] <= oldest + 10,
    )
    frontier.sort((a, b) => born[a] - born[b])
    const budget = Math.max(6, Math.round(origins.length * 0.07))
    for (let n = 0; n < Math.min(budget, frontier.length); n += 1) {
      const origin = frontier[n]
      ink[origin] = fadeDigit(ink[origin], 0.5)
      const span = SCALES[scaleOf[origin]]
      const c0 = origin % cols
      const r0 = (origin / cols) | 0
      for (let dy = 0; dy < span; dy += 1) {
        for (let dx = 0; dx < span; dx += 1) {
          if (!inGrid(c0 + dx, r0 + dy)) continue
          ink[idx(c0 + dx, r0 + dy)] = ink[origin]
        }
      }
      markGlyph(origin)
      if (ink[origin] < 20) clearGlyph(origin)
    }
  }

  const clearAll = () => {
    owner.fill(0)
    ink.fill(0)
    contested.fill(0)
    scaleOf.fill(0)
    dirty.fill(1)
    for (let i = 0; i < originOf.length; i += 1) originOf[i] = i
    seqs.length = 0
    layerCtx.setTransform(1, 0, 0, 1, 0, 0)
    layerCtx.fillStyle = PAPER
    layerCtx.fillRect(0, 0, layer.width, layer.height)
    layerCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  const beginCycle = (nextSeed: number) => {
    seed = nextSeed >>> 0 || 1
    rng = mulberry32(seed)
    elapsed = 0
    phase = 'seeding'
    phaseAge = 0
    replicaAcc = 0
    flickerAcc = 0
    collapseAcc = 0
    nextLineage = 1
    clearAll()
    for (let n = 0; n < SEED_COUNT; n += 1) {
      for (let attempt = 0; attempt < 8; attempt += 1) {
        const c = 2 + ((rng() * Math.max(1, cols - 18)) | 0)
        const r = 2 + ((rng() * Math.max(1, rows - 8)) | 0)
        if (seedAt(c, r)) break
      }
    }
    spawn(
      nextLineage++,
      makeBits(6),
      2,
      snap(4 + ((rng() * Math.max(1, cols - 30)) | 0), 4),
      snap(3 + ((rng() * Math.max(1, rows - 10)) | 0), 4),
    )
    spawn(
      nextLineage++,
      makeBits(5),
      1,
      snap(4 + ((rng() * Math.max(1, cols - 20)) | 0), 2),
      snap(3 + ((rng() * Math.max(1, rows - 8)) | 0), 2),
    )
    measure()
  }

  const advancePhase = () => {
    if (phase === 'seeding' && phaseAge > 12) {
      phase = 'clusters'
      phaseAge = 0
    } else if (
      phase === 'clusters' &&
      phaseAge > 28 &&
      (fill > 0.28 || phaseAge > 52)
    ) {
      phase = 'competition'
      phaseAge = 0
    } else if (
      phase === 'competition' &&
      phaseAge > 36 &&
      (saturationReady(fill, entropy) || phaseAge > 78)
    ) {
      phase = 'saturation'
      phaseAge = 0
    } else if (
      phase === 'saturation' &&
      ((fill >= 0.95 && phaseAge > SATURATION_HOLD) ||
        phaseAge > SATURATION_HOLD + 36)
    ) {
      phase = 'collapse'
      phaseAge = 0
    } else if (
      phase === 'collapse' &&
      (fill < 0.015 || phaseAge > COLLAPSE_SECONDS)
    ) {
      phase = 'silence'
      phaseAge = 0
      clearAll()
      fill = 0
      entropy = 0
    } else if (phase === 'silence' && phaseAge > SILENCE_SECONDS) {
      cycle += 1
      beginCycle((seed * 1664525 + 1013904223 + cycle * 9973) >>> 0)
    }
  }

  const simulate = (dt: number) => {
    elapsed += dt
    phaseAge += dt
    if (phase === 'collapse') {
      collapseAcc += dt
      if (collapseAcc > 0.12) {
        collapseAcc = 0
        collapseStep()
      }
    } else if (phase !== 'silence') {
      replicaAcc += dt
      if (replicaAcc > REPLICA_EVERY) {
        replicaAcc = 0
        const live = seqs.filter((seq) => seq.alive)
        for (const seq of live) seq.wait -= REPLICA_EVERY
        const readySeqs = live.filter((seq) => seq.wait <= 0)
        const picks = Math.max(
          1,
          Math.round(readySeqs.length * (fill > 0.7 ? 0.7 : 0.55)),
        )
        for (let n = 0; n < picks; n += 1) {
          const seq = readySeqs[(rng() * readySeqs.length) | 0]
          if (!seq || seq.wait > 0) continue
          seq.wait = 3.6 + rng() * 2.8
          tryReplica(seq)
        }
        if (phase === 'saturation') fillGaps()
      }
      if (phase !== 'saturation') starve()
      flickerAcc += dt
      if (!reduced && flickerAcc > 1 / FLICKER_HZ) {
        flickerAcc = 0
        flicker()
      }
    }
    measure()
    advancePhase()
  }

  const atlasGlyph = (scale: number) =>
    Math.max(12, Math.round(glyphSize(scale)))

  const atlasRow = (scale: number) => {
    let y = 0
    for (let s = 0; s < scale; s += 1) y += atlasGlyph(s) * ALPHAS.length
    return y
  }

  const rebuildAtlas = () => {
    const atlasW = Math.max(...SCALES.map((_, scale) => atlasGlyph(scale))) * 2
    let atlasH = 0
    for (let s = 0; s < SCALES.length; s += 1) {
      atlasH += atlasGlyph(s) * ALPHAS.length
    }
    atlas.width = Math.max(1, Math.round(atlasW * dpr))
    atlas.height = Math.max(1, Math.round(atlasH * dpr))
    atlasCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
    atlasCtx.clearRect(0, 0, atlasW, atlasH)
    atlasCtx.imageSmoothingEnabled = false
    atlasCtx.textAlign = 'center'
    atlasCtx.textBaseline = 'middle'
    for (let s = 0; s < SCALES.length; s += 1) {
      const g = atlasGlyph(s)
      const y0 = atlasRow(s)
      for (let a = 0; a < ALPHAS.length; a += 1) {
        for (let b = 0; b < 2; b += 1) {
          atlasCtx.font = `500 ${Math.max(12, Math.round(g * 0.78))}px ${FONT}`
          atlasCtx.fillStyle = `rgba(${INK}, ${ALPHAS[a]})`
          atlasCtx.fillText(
            b === 0 ? '0' : '1',
            (b + 0.5) * g,
            y0 + a * g + g * 0.52,
          )
        }
      }
    }
  }

  const paintGlyph = (origin: number) => {
    const scale = scaleOf[origin]
    const g = atlasGlyph(scale)
    const c = origin % cols
    const r = (origin / cols) | 0
    const x = originX + c * cell
    const y = originY + r * cell
    layerCtx.fillStyle = PAPER
    layerCtx.fillRect(x, y, g, g)
    if (!owner[origin] || ink[origin] < 12) return
    if (blocked[origin]) return
    const alphaIndex =
      ink[origin] > 210 ? 3 : ink[origin] > 165 ? 2 : ink[origin] > 120 ? 1 : 0
    const src = g * dpr
    layerCtx.save()
    layerCtx.setTransform(1, 0, 0, 1, 0, 0)
    layerCtx.imageSmoothingEnabled = false
    layerCtx.drawImage(
      atlas,
      bit[origin] * src,
      (atlasRow(scale) + alphaIndex * g) * dpr,
      src,
      src,
      Math.round(x * dpr),
      Math.round(y * dpr),
      src,
      src,
    )
    layerCtx.restore()
  }

  const rebuildLayer = () => {
    layerCtx.setTransform(1, 0, 0, 1, 0, 0)
    layerCtx.fillStyle = PAPER
    layerCtx.fillRect(0, 0, layer.width, layer.height)
    layerCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
    layerCtx.imageSmoothingEnabled = false
    const total = cols * rows
    for (let i = 0; i < total; i += 1) {
      if (owner[i] && originOf[i] === i) paintGlyph(i)
    }
    dirty.fill(0)
  }

  const flushDirty = () => {
    const total = cols * rows
    const seen = new Set<number>()
    for (let i = 0; i < total; i += 1) {
      if (!dirty[i]) continue
      const origin = originOf[i] || i
      if (seen.has(origin)) continue
      seen.add(origin)
      paintGlyph(origin)
    }
    dirty.fill(0)
  }

  const layoutClear = () => {
    const mobile = cssWidth < 641
    const gutter = mobile ? 8 : Math.max(24, (cssWidth - 1128) * 0.5 + 24)
    const back = mobile ? 44 : 36
    const backTop = mobile ? 8 : 12
    return {
      mobile,
      backX: gutter - 14,
      backY: 0,
      backW: back + 40,
      backH: backTop + back + 26,
      labelX: gutter - 16,
      labelY: cssHeight - 148,
      labelW: 312,
      labelH: 148,
    }
  }

  const paintMask = () => {
    const z = layoutClear()
    const wash = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      x: number,
      y: number,
      w: number,
      h: number,
      flip: boolean,
    ) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1)
      g.addColorStop(flip ? 1 : 0, PAPER)
      g.addColorStop(flip ? 0 : 1, 'rgba(246,243,236,0)')
      ctx.fillStyle = g
      ctx.fillRect(x, y, w, h)
    }
    ctx.fillStyle = PAPER
    ctx.fillRect(z.backX, 0, z.backW, z.backH)
    wash(
      z.backX + z.backW,
      0,
      z.backX + z.backW + 22,
      0,
      z.backX + z.backW,
      0,
      22,
      z.backH + 12,
      false,
    )
    if (z.mobile) return
    ctx.fillRect(z.labelX, z.labelY, z.labelW, z.labelH)
    wash(
      0,
      z.labelY - 28,
      0,
      z.labelY,
      z.labelX,
      z.labelY - 28,
      z.labelW + 20,
      28,
      true,
    )
    wash(
      z.labelX + z.labelW,
      0,
      z.labelX + z.labelW + 24,
      0,
      z.labelX + z.labelW,
      z.labelY,
      24,
      z.labelH,
      false,
    )
  }

  const composite = () => {
    if (!ready) return
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = reduced ? reducedFade : 1
    ctx.drawImage(layer, 0, 0)
    ctx.globalAlpha = 1
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    paintMask()
    canvas.dataset.phase = phase
    canvas.dataset.fill = fill.toFixed(3)
  }

  const rebuildBlocked = () => {
    writable = 0
    const zone = layoutClear()
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = originX + c * cell
        const y = originY + r * cell
        let hide =
          x < 6 || y < 6 || x + cell > cssWidth - 6 || y + cell > cssHeight - 6
        if (
          x < zone.backX + zone.backW + 8 &&
          y < zone.backH + 8 &&
          x + cell > zone.backX
        ) {
          hide = true
        }
        if (
          !zone.mobile &&
          x < zone.labelX + zone.labelW + 12 &&
          x + cell > zone.labelX &&
          y + cell > zone.labelY - 12
        ) {
          hide = true
        }
        blocked[idx(c, r)] = hide ? 1 : 0
        if (!hide) writable += 1
      }
    }
    writable = Math.max(1, writable)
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
    const span = Math.min(cssWidth, cssHeight)
    cell = clamp(Math.round(span / 36), 16, 20)
    cols = Math.max(8, Math.floor(cssWidth / cell))
    rows = Math.max(8, Math.floor(cssHeight / cell))
    originX = (cssWidth - cols * cell) * 0.5
    originY = (cssHeight - rows * cell) * 0.5
    alloc(cols * rows)
    rebuildBlocked()
    rebuildAtlas()
    if (!ready) seed = (Math.random() * 0xffffffff) >>> 0 || 1
    beginCycle(seed)
    rebuildLayer()
    ready = true
  }

  const runUntil = (target: ApocalypsePhase) => {
    let guard = 0
    while (phase !== target && guard < 12000) {
      simulate(1 / 10)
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
      seedAt(c, r)
      if (phase === 'silence') {
        phase = 'clusters'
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
        if (reducedFade < 1) reducedFade = clamp(reducedFade + step * 2.4, 0, 1)
        else if (reducedHold > 4.2) {
          reducedHold = 0
          reducedFade = 0.2
          const order: ApocalypsePhase[] = [
            'seeding',
            'clusters',
            'competition',
            'saturation',
            'collapse',
            'silence',
          ]
          const next = order[(order.indexOf(phase) + 1) % order.length]
          if (next === 'seeding') {
            cycle += 1
            beginCycle((seed * 1664525 + 1013904223 + cycle) >>> 0)
          } else runUntil(next)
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
      runUntil('clusters')
      reducedFade = 1
      composite()
    },
    phase() {
      return phase
    },
    cycleSeconds() {
      return APOCALYPSE_CYCLE_SECONDS
    },
    destroy() {
      ready = false
    },
  }
}
