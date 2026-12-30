import type { LocalizedHow } from '../how'

const ENGINE = 'src/studies/duals/engine.ts'

export const dualsHow: LocalizedHow = {
  es: {
    lead: 'Dos pinceles invisibles recorren el papel y dejan una tinta que acaba por borrarse.',
    entries: [
      {
        title: 'Dos recorridos',
        fn: 'steerBrush',
        file: ENGINE,
        formula: 'steerBrush',
        body: 'Un trazo avanza de forma continua y el otro, a saltos. Cada punta gira alrededor de un centro común, y el pincel húmedo y el seco cambian de rumbo de manera distinta.',
      },
      {
        title: 'Cerdas con inercia',
        fn: 'stepBristles',
        file: ENGINE,
        formula: 'stepBristles',
        body: 'Cada cerda va unida al pincel como por un muelle. Al girar se retrasa un poco y vuelve a su sitio, y ese retraso es lo que abre y deshilacha el trazo.',
      },
      {
        title: 'Tinta húmeda y seca',
        fn: 'stampBrush',
        file: ENGINE,
        formula: 'stampBrush',
        body: 'El trazo húmedo se ve más ancho y seguido; el seco, más fino y entrecortado. Cada cerda deja el tramo que acaba de recorrer, con un grosor que depende de la presión y de su longitud.',
      },
      {
        title: 'La tinta se borra',
        fn: 'fadeInk',
        file: ENGINE,
        formula: 'fadeInk',
        body: 'La marca permanece un momento y luego desaparece. Cada pocos fotogramas se resta un poco de opacidad a toda la capa, y los restos más tenues se eliminan del todo.',
      },
    ],
  },
  en: {
    lead: 'Two invisible brushes travel the paper and leave ink that eventually lifts away.',
    entries: [
      {
        title: 'Two paths',
        fn: 'steerBrush',
        file: ENGINE,
        formula: 'steerBrush',
        body: 'One stroke advances continuously and the other in steps. Each tip turns around a shared centre, and the wet and dry brushes change course in different ways.',
      },
      {
        title: 'Bristles with inertia',
        fn: 'stepBristles',
        file: ENGINE,
        formula: 'stepBristles',
        body: 'Each bristle is tied to the brush as if by a spring. When the brush turns, the bristle lags and then returns, and that lag is what opens and frays the stroke.',
      },
      {
        title: 'Wet ink and dry ink',
        fn: 'stampBrush',
        file: ENGINE,
        formula: 'stampBrush',
        body: 'The wet stroke looks wider and more continuous; the dry one, finer and more broken. Each bristle marks the stretch it has just travelled, with a thickness set by pressure and length.',
      },
      {
        title: 'The ink lifts',
        fn: 'fadeInk',
        file: ENGINE,
        formula: 'fadeInk',
        body: 'The mark remains for a moment and then vanishes. Every few frames a little opacity is taken from the whole layer, and the faintest remnants are cleared away.',
      },
    ],
  },
}
