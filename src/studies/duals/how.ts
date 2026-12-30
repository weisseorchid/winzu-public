import type { LocalizedHow } from '../how'

const ENGINE = 'src/studies/duals/engine.ts'

export const dualsHow: LocalizedHow = {
  es: {
    lead: 'Dos pinceles invisibles recorren el papel. Cada punta gira alrededor de un centro que se desplaza despacio; 44 cerdas siguen esa punta y dejan tinta que después se borra.',
    entries: [
      {
        fn: 'steerBrush',
        file: ENGINE,
        formula: 'θ ← θ + (0.48 sin(1.05 φ) + 0.26 sin(0.41 φ + 0.8) + 0.1) Δt',
        body: 'El bermellón, húmedo, avanza el ángulo con esos senos. El carbón, seco, gira a saltos de 0,42 o 0,16 radianes. La punta queda en el centro más el alcance por el coseno y el seno del ángulo, así un trazo sale continuo y el otro, más quebrado.',
      },
      {
        fn: 'stepBristles',
        file: ENGINE,
        formula: 'a = (x_obj − x) k − v c',
        body: 'Cada cerda es un muelle amortiguado hacia su sitio en el abanico. El húmedo usa k = 92 y c = 14; el seco, k = 118 y c = 17. Las cerdas de fuera son un poco más blandas, y el trazo se abre y se deshilacha.',
      },
      {
        fn: 'stampBrush',
        file: ENGINE,
        body: 'Si el pincel ha avanzado lo bastante, cada cerda pinta el segmento entre su posición anterior y la actual. El húmedo traza más ancho (1,72 frente a 1,08) y se salta menos huecos. El seco deja más claros y se corta antes cuando le queda poca tinta.',
      },
      {
        fn: 'fadeInk',
        file: ENGINE,
        formula: 'α ← α (1 − 0.017)',
        body: 'Cada dos fotogramas se resta un poco de opacidad a toda la capa de tinta. Cada 90 fotogramas se borran los restos con alfa menor que 12. Por eso la marca permanece un momento y desaparece.',
      },
    ],
  },
  en: {
    lead: 'Two invisible brushes travel the paper. Each tip turns around a centre that drifts slowly; 44 bristles follow that tip and leave ink that later lifts away.',
    entries: [
      {
        fn: 'steerBrush',
        file: ENGINE,
        formula: 'θ ← θ + (0.48 sin(1.05 φ) + 0.26 sin(0.41 φ + 0.8) + 0.1) Δt',
        body: 'The wet vermilion brush advances its angle with those sines. The dry charcoal brush turns in steps of 0.42 or 0.16 radians. The tip sits at the centre plus the reach times the cosine and sine of the angle, so one stroke stays continuous and the other more broken.',
      },
      {
        fn: 'stepBristles',
        file: ENGINE,
        formula: 'a = (x_obj − x) k − v c',
        body: 'Each bristle is a damped spring toward its place in the fan. The wet brush uses k = 92 and c = 14; the dry brush uses k = 118 and c = 17. Outer bristles are slightly softer, so the stroke opens and frays.',
      },
      {
        fn: 'stampBrush',
        file: ENGINE,
        body: 'Once the brush has travelled far enough, each bristle paints the segment from its previous position to the current one. The wet brush is wider (1.72 against 1.08) and skips fewer gaps. The dry brush leaves more breaks and stops sooner when little ink remains.',
      },
      {
        fn: 'fadeInk',
        file: ENGINE,
        formula: 'α ← α (1 − 0.017)',
        body: 'Every two frames a little opacity is taken from the whole ink layer. Every 90 frames, remnants with alpha below 12 are cleared. The mark remains for a moment and then vanishes.',
      },
    ],
  },
}
