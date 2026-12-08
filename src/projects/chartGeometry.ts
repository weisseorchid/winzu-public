export type SparkPoint = { x: number; y: number }

export const SPARK_VIEW = { width: 160, height: 48 } as const

export type Sparkline = {
  points: string
  start: SparkPoint
  dot: SparkPoint
  baseline: { x1: number; x2: number; y: number }
}

export type WeekBar = {
  x: number
  y: number
  width: number
  height: number
  kind: 'on' | 'zero' | 'partial'
}

const round = (value: number) => Math.round(value * 10) / 10

/** Step line across 160×48. Y uses the full height, inset by half the stroke. */
export function sparkline(
  history: readonly { date: string; insurers: number }[],
): Sparkline | null {
  if (history.length < 3) return null
  const { width, height } = SPARK_VIEW
  const stroke = 1.5
  const inset = stroke / 2
  const dotRadius = 2.5
  const x0 = inset
  const x1 = width - dotRadius
  const yTop = inset
  const yBottom = height - inset
  const start = Date.parse(`${history[0].date}T00:00:00Z`)
  const end = Date.parse(`${history[history.length - 1].date}T00:00:00Z`)
  const values = history.map((point) => point.insurers)
  const low = Math.min(...values)
  const high = Math.max(...values)
  const xOf = (date: string) => {
    const time = Date.parse(`${date}T00:00:00Z`)
    if (end === start) return (x0 + x1) / 2
    return x0 + ((time - start) / (end - start)) * (x1 - x0)
  }
  const yOf = (value: number) => {
    if (high === low) return (yTop + yBottom) / 2
    return yBottom - ((value - low) / (high - low)) * (yBottom - yTop)
  }
  const coords: [number, number][] = []
  history.forEach((point, index) => {
    const x = xOf(point.date)
    const y = yOf(point.insurers)
    if (index === 0) {
      coords.push([x, y])
      return
    }
    coords.push([x, coords[coords.length - 1][1]])
    coords.push([x, y])
  })
  const first = coords[0]
  const last = coords[coords.length - 1]
  return {
    points: coords.map(([x, y]) => `${round(x)},${round(y)}`).join(' '),
    start: { x: round(first[0]), y: round(first[1]) },
    dot: { x: round(last[0]), y: round(last[1]) },
    baseline: { x1: round(x0), x2: round(x1), y: round(yBottom) },
  }
}

/** Weekly bars across 160×32. The last bar is hollow when the week is partial. */
export function weeklyBars(
  commits: readonly number[],
  partial: boolean,
): WeekBar[] | null {
  if (commits.length < 3) return null
  const gap = 3
  const inner = 159
  const width = (inner - gap * (commits.length - 1)) / commits.length
  const max = Math.max(...commits, 1)
  const plot = 30
  const bottom = 32
  return commits.map((value, index) => {
    const height = value === 0 ? 1.5 : round((value / max) * plot)
    const last = index === commits.length - 1
    const kind = value === 0 ? 'zero' : last && partial ? 'partial' : 'on'
    return {
      x: round(index * (width + gap)),
      y: round(bottom - height),
      width: round(width),
      height,
      kind,
    }
  })
}
