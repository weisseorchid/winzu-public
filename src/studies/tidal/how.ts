import type { LocalizedHow } from '../how'

const ENGINE = 'src/studies/tidal/engine.ts'

export const tidalHow: LocalizedHow = {
  es: {
    lead: 'Hilos rectos dibujan un paraboloide hiperbólico. En modo estructural solo viaja la luz; en modo fluido la superficie se deforma.',
    entries: [
      {
        title: 'La curvatura respira',
        fn: 'curvature',
        file: ENGINE,
        formula: 'curvature',
        body: 'El cruce de los hilos se abre y se cierra despacio. La curvatura oscila con el tiempo y tuerce el paraboloide en cada fotograma.',
      },
      {
        title: 'Rectas o deformación',
        fn: 'surfaceZ',
        file: ENGINE,
        formula: 'surfaceZ',
        body: 'En modo estructural cada hilo sigue recto. En modo fluido se añade una onda a la altura, y el hilo deja de ser una recta.',
      },
      {
        title: 'Luz que viaja',
        fn: 'wirePhase',
        file: ENGINE,
        formula: 'wirePhase',
        body: 'Un destello recorre cada familia de hilos. La fase avanza con el tiempo y con la posición del hilo.',
      },
      {
        title: 'Un destello breve',
        fn: 'crest',
        file: ENGINE,
        formula: 'crest',
        body: 'El brillo aparece y se apaga en un instante. Esa potencia estrecha el seno, y en cada cruce el nodo toma el mayor de los dos destellos.',
      },
    ],
  },
  en: {
    lead: 'Straight wires draw a hyperbolic paraboloid. In Structural mode only the light travels; in Fluid mode the surface deforms.',
    entries: [
      {
        title: 'The curvature breathes',
        fn: 'curvature',
        file: ENGINE,
        formula: 'curvature',
        body: 'The crossing of the wires opens and closes slowly. Curvature oscillates with time and twists the paraboloid on each frame.',
      },
      {
        title: 'Straight or deformed',
        fn: 'surfaceZ',
        file: ENGINE,
        formula: 'surfaceZ',
        body: 'In Structural mode each wire stays straight. In Fluid mode a wave is added to the height, and the wire is no longer a straight line.',
      },
      {
        title: 'Travelling light',
        fn: 'wirePhase',
        file: ENGINE,
        formula: 'wirePhase',
        body: 'A flash travels along each family of wires. Phase advances with time and with the wire’s place.',
      },
      {
        title: 'A brief flash',
        fn: 'crest',
        file: ENGINE,
        formula: 'crest',
        body: 'The brightness appears and fades in an instant. That power narrows the sine, and at each crossing the node takes the larger of the two flashes.',
      },
    ],
  },
}
