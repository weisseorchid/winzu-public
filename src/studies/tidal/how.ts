import type { LocalizedHow } from '../how'

const ENGINE = 'src/studies/tidal/engine.ts'

export const tidalHow: LocalizedHow = {
  es: {
    lead: 'Cuarenta y cinco hilos en cada dirección dibujan un paraboloide hiperbólico. En modo estructural las reglas siguen rectas y solo viaja la luz; en modo fluido la propia superficie se deforma.',
    entries: [
      {
        fn: 'curvature',
        file: ENGINE,
        formula: 'k(t) = 1.18 + 0.34 sin(0.28 t)',
        body: 'La curvatura respira: el cruce de las reglas se abre y se cierra despacio. Ese valor k es el que tuerce el paraboloide en cada fotograma.',
      },
      {
        fn: 'surfaceZ',
        file: ENGINE,
        formula: 'z = k x y',
        body: 'En estructural, cada hilo deja x o y fijo, así que z cambia de forma lineal y la regla sigue recta. En fluido se suma 0,3 · e(x, y) · sin(0,98 t + 2,2 (u + v)), con e = 0,62 + 0,38 (1 − 0,28 (x² + y²)). Entonces el hilo se muestrea en 32 tramos y deja de ser recto.',
      },
      {
        fn: 'wirePhase',
        file: ENGINE,
        formula: 'φ₁ = 1.12 t + 2.4 u · 2π',
        body: 'La segunda familia usa 0,86 t + 1,95 u · 2π. La fase avanza con el tiempo y con la posición del hilo, así que una onda de luz recorre cada dirección.',
      },
      {
        fn: 'crest',
        file: ENGINE,
        formula: 'c(φ) = ((1 + sin φ) / 2)⁴',
        body: 'Esa potencia estrecha el seno en un destello breve. En estructural las líneas no se doblan: solo cambia el brillo. En cada cruce, el nodo toma el máximo de las dos crestas.',
      },
    ],
  },
  en: {
    lead: 'Forty-five wires in each direction draw a hyperbolic paraboloid. In Structural mode the rulers stay straight and only the light travels; in Fluid mode the surface itself deforms.',
    entries: [
      {
        fn: 'curvature',
        file: ENGINE,
        formula: 'k(t) = 1.18 + 0.34 sin(0.28 t)',
        body: 'The curvature breathes: the crossing of the rulers opens and closes slowly. That value k is what twists the paraboloid on each frame.',
      },
      {
        fn: 'surfaceZ',
        file: ENGINE,
        formula: 'z = k x y',
        body: 'In Structural mode each wire holds x or y fixed, so z changes linearly and the ruler stays straight. In Fluid mode the engine adds 0.3 · e(x, y) · sin(0.98 t + 2.2 (u + v)), with e = 0.62 + 0.38 (1 − 0.28 (x² + y²)). The wire is then sampled in 32 steps and is no longer straight.',
      },
      {
        fn: 'wirePhase',
        file: ENGINE,
        formula: 'φ₁ = 1.12 t + 2.4 u · 2π',
        body: 'The second family uses 0.86 t + 1.95 u · 2π. Phase advances with time and with the wire’s place, so a wave of light travels along each direction.',
      },
      {
        fn: 'crest',
        file: ENGINE,
        formula: 'c(φ) = ((1 + sin φ) / 2)⁴',
        body: 'That power narrows the sine into a brief flash. In Structural mode the lines do not bend: only the brightness changes. At each crossing, the node takes the larger of the two crests.',
      },
    ],
  },
}
