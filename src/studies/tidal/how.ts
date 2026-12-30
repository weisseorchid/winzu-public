import type { LocalizedHow } from '../how'

const ENGINE = 'src/studies/tidal/engine.ts'

export const tidalHow: LocalizedHow = {
  es: {
    lead: 'Hilos rectos dibujan un paraboloide hiperbólico. En modo estructural solo viaja la luz; en modo fluido la propia superficie se deforma.',
    entries: [
      {
        title: 'La curvatura respira',
        fn: 'curvature',
        file: ENGINE,
        formula: 'curvature',
        body: 'La superficie se abre y se cierra despacio. Una oscilación lenta hace variar su curvatura, y todos los hilos la siguen a la vez.',
      },
      {
        title: 'Una curva hecha de rectas',
        fn: 'surfaceZ',
        file: ENGINE,
        formula: 'surfaceZ',
        body: 'Cada hilo mantiene fija una de sus coordenadas, así que su altura varía en línea recta a lo largo de la otra. La curva solo aparece al verlos juntos; en modo fluido se suma una onda que sí los dobla.',
      },
      {
        title: 'Luz que viaja',
        fn: 'wirePhase',
        file: ENGINE,
        formula: 'wirePhase',
        body: 'Un destello recorre cada familia de hilos. Cada hilo brilla con un pequeño desfase respecto al anterior, y ese desfase se percibe como una onda en movimiento.',
      },
      {
        title: 'Un destello breve',
        fn: 'crest',
        file: ENGINE,
        formula: 'crest',
        body: 'El brillo aparece y se apaga en poco tiempo. Elevar la onda a la cuarta potencia estrecha su cresta, y cada cruce toma el brillo del hilo más intenso.',
      },
    ],
  },
  en: {
    lead: 'Straight wires draw a hyperbolic paraboloid. In Structural mode only the light travels; in Fluid mode the surface itself deforms.',
    entries: [
      {
        title: 'The curvature breathes',
        fn: 'curvature',
        file: ENGINE,
        formula: 'curvature',
        body: 'The surface opens and closes slowly. A slow oscillation varies its curvature, and every wire follows it together.',
      },
      {
        title: 'A curve made of straight lines',
        fn: 'surfaceZ',
        file: ENGINE,
        formula: 'surfaceZ',
        body: 'Each wire holds one coordinate fixed, so its height varies in a straight line along the other. The curve appears only when they are seen together; in Fluid mode a wave is added that does bend them.',
      },
      {
        title: 'Travelling light',
        fn: 'wirePhase',
        file: ENGINE,
        formula: 'wirePhase',
        body: 'A flash travels along each family of wires. Each wire brightens with a small phase shift from the one before, and that shift reads as a moving wave.',
      },
      {
        title: 'A brief flash',
        fn: 'crest',
        file: ENGINE,
        formula: 'crest',
        body: 'The brightness appears and fades in a short time. Raising the wave to the fourth power narrows its crest, and each crossing takes the brightness of the stronger wire.',
      },
    ],
  },
}
