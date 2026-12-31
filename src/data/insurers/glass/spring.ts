/** Tiny damped springs. No library — used by the glass chart rAF loop. */

export type Spring = {
  value: number
  velocity: number
  target: number
}

export function createSpring(value: number): Spring {
  return { value, velocity: 0, target: value }
}

export function snapSpring(spring: Spring, value: number): void {
  spring.value = value
  spring.velocity = 0
  spring.target = value
}

export function springSettled(spring: Spring, epsilon = 0.04): boolean {
  return (
    Math.abs(spring.value - spring.target) <= epsilon &&
    Math.abs(spring.velocity) <= epsilon * 8
  )
}

/**
 * Semi-implicit Euler with a couple of substeps so a 4×-throttled frame
 * still stays stable. `zeta` of 1 is critically damped; below 1 overshoots.
 */
export function stepSpring(
  spring: Spring,
  dt: number,
  omega: number,
  zeta: number,
): void {
  const clamped = Math.min(Math.max(dt, 0), 1 / 20)
  const steps = clamped > 1 / 50 ? 3 : 2
  const h = clamped / steps
  for (let i = 0; i < steps; i += 1) {
    const acc =
      -2 * zeta * omega * spring.velocity -
      omega * omega * (spring.value - spring.target)
    spring.velocity += acc * h
    spring.value += spring.velocity * h
  }
}
