/** Fritsch–Carlson monotone cubic interpolation. No overshoot. */

export type CurvePoint = { x: number; y: number }

export function monotoneTangents(points: CurvePoint[]): number[] {
  const n = points.length
  const tangents = new Array<number>(n).fill(0)
  if (n < 2) return tangents

  const delta = new Array<number>(n - 1)
  for (let i = 0; i < n - 1; i += 1) {
    const dx = points[i + 1].x - points[i].x
    delta[i] = dx === 0 ? 0 : (points[i + 1].y - points[i].y) / dx
  }

  tangents[0] = delta[0]
  tangents[n - 1] = delta[n - 2]
  for (let i = 1; i < n - 1; i += 1) {
    tangents[i] =
      delta[i - 1] * delta[i] <= 0 ? 0 : (delta[i - 1] + delta[i]) / 2
  }

  for (let i = 0; i < n - 1; i += 1) {
    if (delta[i] === 0) {
      tangents[i] = 0
      tangents[i + 1] = 0
      continue
    }
    const a = tangents[i] / delta[i]
    const b = tangents[i + 1] / delta[i]
    const sum = a * a + b * b
    if (sum > 9) {
      const scale = 3 / Math.sqrt(sum)
      tangents[i] = scale * a * delta[i]
      tangents[i + 1] = scale * b * delta[i]
    }
  }

  return tangents
}

export function sampleMonotone(
  points: CurvePoint[],
  tangents: number[],
  x: number,
): number {
  const n = points.length
  if (n === 0) return 0
  if (n === 1 || x <= points[0].x) return points[0].y
  if (x >= points[n - 1].x) return points[n - 1].y

  let lo = 0
  let hi = n - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (points[mid].x <= x) lo = mid
    else hi = mid
  }

  const x0 = points[lo].x
  const x1 = points[hi].x
  const dx = x1 - x0
  if (dx === 0) return points[lo].y
  const t = (x - x0) / dx
  const t2 = t * t
  const t3 = t2 * t
  const h00 = 2 * t3 - 3 * t2 + 1
  const h10 = t3 - 2 * t2 + t
  const h01 = -2 * t3 + 3 * t2
  const h11 = t3 - t2
  return (
    h00 * points[lo].y +
    h10 * dx * tangents[lo] +
    h01 * points[hi].y +
    h11 * dx * tangents[hi]
  )
}

export function niceMax(value: number): number {
  if (value <= 1) return 1
  const exponent = Math.floor(Math.log10(value))
  const magnitude = 10 ** exponent
  const fraction = value / magnitude
  const steps = [1, 1.5, 2, 2.5, 4, 5, 8, 10]
  const step = steps.find((item) => fraction <= item) ?? 10
  return step * magnitude
}
