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
        body: 'El trazo húmedo fluye y el seco avanza a tirones. El primero gira siguiendo la suma de dos ondas suaves; el segundo cambia de rumbo a saltos bruscos.',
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
        body: 'El trazo húmedo es ancho y continuo; el seco, fino y entrecortado. Cada cerda pinta el tramo que acaba de recorrer, y las del pincel seco se interrumpen más a menudo y se agotan antes.',
      },
      {
        title: 'La tinta se desvanece',
        fn: 'fadeInk',
        file: ENGINE,
        formula: 'fadeInk',
        body: 'La marca permanece un momento y luego desaparece. La opacidad de toda la tinta se reduce en la misma proporción una y otra vez, así que se apaga poco a poco.',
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
        body: 'The wet stroke flows and the dry one advances in jerks. The first turns with the sum of two gentle waves; the second changes course in abrupt steps.',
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
        body: 'The wet stroke is wide and continuous; the dry one, fine and broken. Each bristle paints the stretch it has just travelled, and those of the dry brush break off more often and run out sooner.',
      },
      {
        title: 'The ink fades',
        fn: 'fadeInk',
        file: ENGINE,
        formula: 'fadeInk',
        body: 'The mark remains for a moment and then vanishes. The opacity of all the ink is reduced by the same proportion again and again, so it fades gradually.',
      },
    ],
  },
}
